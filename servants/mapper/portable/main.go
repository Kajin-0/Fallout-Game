// Local static launcher for the extracted World Mapper. Go 1.24 or later.
// The only dynamic response is the same playtest bootstrap as serve.py.
package main

import (
	"bytes"
	"errors"
	"flag"
	"fmt"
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
	root  *os.Root
	host  string
	play  []byte
	entry string
}

var types = map[string]string{
	".html": "text/html; charset=utf-8", ".css": "text/css", ".json": "application/json",
	".js": "text/javascript", ".mjs": "text/javascript", ".png": "image/png",
	".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
	".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf",
}

func (s *site) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Referrer-Policy", "no-referrer")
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
	http.ServeContent(w, r, name, stat.ModTime(), f)
}

func run() error {
	baseName := strings.TrimSuffix(filepath.Base(os.Args[0]), filepath.Ext(os.Args[0]))
	game := flag.Bool("game", strings.EqualFold(baseName, "DryWells"), "Play the settlement directly")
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
	for _, file := range []string{"kit/catalog.json", "servants/mapper/index.html", "servants/mapper/mile-nine-b.json", "servants/mapper/game.html", "servants/mapper/dry-wells.json"} {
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
	url := "http://" + host + entry
	fmt.Println(title, "  ", url)
	if *game {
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
	server := http.Server{Handler: &site{root, host, play, entry}, ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 30 * time.Second}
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
