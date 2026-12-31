// Local static launcher for the extracted World Mapper. Go 1.24 or later.
// The only dynamic response is the same playtest bootstrap as serve.py.
package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"time"
)

type site struct {
	root    *os.Root
	host    string
	play    []byte
	entry   string
	aliases map[string]string
	tags    map[string]string
}

var types = map[string]string{
	".mp4":  "video/mp4",
	".html": "text/html; charset=utf-8", ".css": "text/css", ".json": "application/json",
	".js": "text/javascript", ".mjs": "text/javascript", ".png": "image/png",
	".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
	".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf",
}

func (s *site) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Referrer-Policy", "no-referrer")
	// A different installation can use this same loopback origin tomorrow.
	// Validate against its content, never a ZIP timestamp or a guessed age.
	w.Header().Set("Cache-Control", "no-cache")
	if r.Host != s.host || (r.Method != "GET" && r.Method != "HEAD") {
		http.Error(w, "Local read-only server", http.StatusForbidden)
		return
	}
	url := r.URL.Path
	switch url {
	case "/":
		http.Redirect(w, r, s.entry, http.StatusFound)
		return
	case "/mapper":
		http.Redirect(w, r, "/mapper/", http.StatusFound)
		return
	case "/mapper/":
		url = "/mapper/index.html"
	case "/playtest.html":
		w.Header().Set("Content-Type", types[".html"])
		http.ServeContent(w, r, url, time.Time{}, bytes.NewReader(s.play))
		return
	case "/favicon.ico":
		w.WriteHeader(http.StatusNoContent)
		return
	}
	name := strings.TrimPrefix(url, "/")
	if !fs.ValidPath(name) || strings.ContainsAny(name, "\\:") {
		http.NotFound(w, r)
		return
	}
	switch {
	case strings.HasPrefix(name, "mapper/kit/"):
		name = strings.TrimPrefix(name, "mapper/")
	case name == "index.html", strings.HasPrefix(name, "art/"), strings.HasPrefix(name, "data/"),
		strings.HasPrefix(name, "engine/"), strings.HasPrefix(name, "mapper/"):
		name = "servants/" + name
	default:
		http.NotFound(w, r)
		return
	}
	mt, ok := types[strings.ToLower(path.Ext(name))]
	if !ok {
		http.NotFound(w, r)
		return
	}
	if canonical, ok := s.aliases[name]; ok {
		name = canonical
	}
	f, err := s.root.Open(filepath.FromSlash(name))
	if err != nil {
		http.NotFound(w, r)
		return
	}
	defer f.Close()
	stat, err := f.Stat()
	if err != nil || !stat.Mode().IsRegular() {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", mt)
	if tag := s.tags[name]; tag != "" {
		w.Header().Set("ETag", `"`+tag+`"`)
	}
	http.ServeContent(w, r, name, time.Time{}, f)
}

// Only art files with equal digests and extensions can share storage.
// Resolving an alias is internal. The browser still gets its original URL.
func aliases(root *os.Root) (map[string]string, error) {
	found := map[string]string{}
	f, err := root.Open("ART-ALIASES.json")
	if errors.Is(err, fs.ErrNotExist) {
		return found, nil
	}
	if err != nil {
		return nil, err
	}
	defer f.Close()
	if err = json.NewDecoder(f).Decode(&found); err != nil {
		return nil, err
	}
	for a, b := range found {
		media := func(n string) bool {
			ext := path.Ext(n)
			return fs.ValidPath(n) && !strings.ContainsAny(n, "\\:") &&
				(ext == ".png" || ext == ".webp" || ext == ".jpg") &&
				(strings.HasPrefix(n, "servants/art/") || strings.HasPrefix(n, "kit/"))
		}
		if !media(a) || !media(b) || path.Ext(a) != path.Ext(b) || strings.Split(a, "/")[0] != strings.Split(b, "/")[0] || found[b] != "" {
			return nil, errors.New("Invalid art alias")
		}
	}
	return found, nil
}

func readTags(root *os.Root) (map[string]string, error) {
	inventory, err := root.Open("SHA256SUMS")
	if err != nil {
		return nil, err
	}
	defer inventory.Close()
	table, err := io.ReadAll(inventory)
	if err != nil {
		return nil, err
	}
	tags := map[string]string{}
	for _, line := range strings.Split(strings.TrimSpace(string(table)), "\n") {
		want, name, ok := strings.Cut(strings.TrimSuffix(line, "\r"), "  ")
		if !ok || len(want) != 64 || !fs.ValidPath(name) || strings.ContainsAny(name, "\\:") {
			return nil, errors.New("Invalid installation inventory")
		}
		if _, err := hex.DecodeString(want); err != nil || tags[name] != "" {
			return nil, errors.New("Invalid or duplicate content tag")
		}
		tags[name] = want
	}
	return tags, nil
}

func integrity(root *os.Root, links, tags map[string]string) error {
	checked := map[string]bool{}
	for name, want := range tags {
		file, err := root.Open(filepath.FromSlash(name))
		if err != nil {
			return err
		}
		h := sha256.New()
		_, err = io.Copy(h, file)
		file.Close()
		if err != nil {
			return err
		}
		if want != fmt.Sprintf("%x", h.Sum(nil)) {
			return fmt.Errorf("Changed or incomplete file %s", name)
		}
		checked[name] = true
	}
	for _, name := range links {
		if !checked[name] {
			return errors.New("Missing shared art")
		}
	}
	if !checked["servants/index.html"] || !checked["kit/catalog.json"] {
		return errors.New("Missing installation inventory")
	}
	fmt.Println("Verified", len(checked), "installed files and", len(links), "art aliases.")
	return nil
}

func run() error {
	baseName := strings.TrimSuffix(filepath.Base(os.Args[0]), filepath.Ext(os.Args[0]))
	game := flag.Bool("game", strings.EqualFold(baseName, "DryWells"), "Play the settlement directly")
	frontier := flag.Bool("frontier", strings.EqualFold(baseName, "NorthernFrontier"), "Play the regional campaign")
	rebuild := flag.Bool("f05", false, "Play the four-town draft in separate slots")
	surveyed := flag.Bool("m01", false, "Start the surveyed campaign in its own save slots")
	editSurvey := flag.Bool("edit-m01", false, "Edit the surveyed campaign")
	archive := flag.Bool("survey", false, "Open the developer location index")
	charter := flag.Bool("f06", false, "Play From Servitude to Sovereignty")
	editCharter := flag.Bool("edit-f06", false, "Open the Charter project")
	editTowns := flag.Bool("edit-f05", false, "Open the four-town Mapper workspace")
	verify := flag.Bool("verify", false, "Check all files against the included inventory and exit")
	port := flag.Int("port", 8175, "Loopback port")
	auto := flag.Bool("open", runtime.GOOS == "windows", "Open the default browser on Windows")
	flag.Parse()
	if *port < 1 || *port > 65535 {
		return errors.New("choose a port from 1 to 65535")
	}
	exe, err := os.Executable()
	if err != nil {
		return err
	}
	base := filepath.Dir(exe)
	root, err := os.OpenRoot(base)
	if err != nil {
		return err
	}
	defer root.Close()
	table, err := aliases(root)
	if err != nil {
		return err
	}
	tags, err := readTags(root)
	if err != nil && (*verify || !errors.Is(err, fs.ErrNotExist)) {
		return err
	}
	if *verify {
		return integrity(root, table, tags)
	}
	for _, file := range []string{"kit/catalog.json", "servants/mapper/index.html", "servants/mapper/mile-nine-b.json", "servants/mapper/game.html", "servants/mapper/dry-wells.json", "servants/mapper/frontier.html", "servants/mapper/frontier/main.mjs"} {
		if _, err := root.Stat(filepath.FromSlash(file)); err != nil {
			return errors.New("Extract the entire ZIP before starting World Mapper.")
		}
	}
	source, err := os.ReadFile(filepath.Join(base, "servants", "index.html"))
	if err != nil {
		return err
	}
	if !bytes.Contains(source, []byte("<head>")) {
		return errors.New("Missing game entry point")
	}
	play := bytes.Replace(source, []byte("<head>"), []byte(`<head><script src="mapper/runtime.js"></script>`), 1)
	if _, err := root.Stat("servants/art/dialogue-private.webp"); err == nil {
		play = bytes.Replace(play, []byte("<head>"), []byte(`<head><meta name="dialogue-frame" content="art/dialogue-private.webp">`), 1)
		for _, name := range []string{"dottie-private", "lenora-private", "courier-private", "scout-private"} {
			script := "art/" + name + "/manifest.js"
			if _, err := root.Stat("servants/" + script); err == nil {
				play = bytes.Replace(play, []byte("<head>"), []byte(`<head><script defer src="`+script+`"></script>`), 1)
			}
		}
	}
	if _, err := root.Stat("servants/art/cursors-private/manifest.js"); err == nil {
		play = bytes.Replace(play, []byte("<head>"), []byte(`<head><script src="art/cursors-private/manifest.js"></script>`), 1)
	}
	if _, err := root.Stat("servants/mapper/album/frames.json"); err == nil {
		play = bytes.Replace(play, []byte("<head>"), []byte(`<head data-stills="1">`), 1)
	}
	host := net.JoinHostPort("127.0.0.1", strconv.Itoa(*port))
	listener, err := net.Listen("tcp4", host)
	if err != nil {
		return fmt.Errorf("cannot open %s. Close the old launcher or choose another --port", host)
	}
	defer listener.Close()
	entry := "/mapper/"
	title := "World Mapper"
	if *game {
		entry = "/mapper/game.html"
		title = "Dry Wells"
	}
	if *frontier || *rebuild || *charter || *surveyed {
		entry = "/mapper/frontier.html"
		title = "The Northern Frontier"
		if _, err := root.Stat(filepath.FromSlash("servants/mapper/frontier.html")); err != nil {
			return errors.New("Extract the complete campaign package.")
		}
	}
	if *surveyed || *editSurvey || *archive {
		if _, err := root.Stat("kit/survey/index.json"); err != nil {
			return errors.New("This installation has no local survey. Extract the complete M01 package.")
		}
	}
	if *surveyed {
		entry += "?m01=1"
		title = "Servants of the Gate · M01"
	} else if *editSurvey {
		entry = "/mapper/?edit=m01"
		title = "World Mapper · M01"
	} else if *archive {
		entry = "/mapper/survey.html"
		title = "World Mapper · Developer access"
	} else if *charter {
		entry += "?f06=1"
		title = "From Servitude to Sovereignty"
	} else if *editCharter {
		entry = "/mapper/?edit=f06"
		title = "World Mapper · F06"
	} else if *rebuild {
		entry += "?f05=1"
		title = "F05 · The Northern Frontier"
	} else if *editTowns {
		entry = "/mapper/?edit=f05"
		title = "World Mapper · F05"
	}
	url := "http://" + host + entry
	fmt.Println(title, "  ", url)
	if *frontier || *rebuild || *charter || *surveyed {
		fmt.Println("F2 roads. F6 quick save. F7 load, export or start again.")
	} else if *game {
		fmt.Println("F1 controls. F6 quick save. F7 load, export or start again.")
	} else {
		fmt.Println("Open a project, then press F5 to play or return.")
	}
	fmt.Println("Keep this window open. Press Ctrl+C to stop.")
	if *auto && runtime.GOOS == "windows" {
		if err := exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url).Start(); err != nil {
			fmt.Println("Open the address above in a desktop browser.")
		}
	}
	server := http.Server{Handler: &site{root, host, play, entry, table, tags}, ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 30 * time.Second}
	return server.Serve(listener)
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		if runtime.GOOS == "windows" {
			fmt.Println("Press Enter to close.")
			fmt.Scanln()
		}
		os.Exit(1)
	}
}
