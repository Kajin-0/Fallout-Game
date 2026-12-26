# World Mapper · Mile Nine Workshop

Mile Nine is an original roadside repair bay made from individually registered tiles and sprites. The editor and the Servants playtest open the same map. No archive, extracted art or audio is distributed here.

## Local launch

Use Python 3.10 or newer with Pillow 12.1 and desktop Chromium. Start at the repository root. Set `MAPZIP` to the read-only source and `REVIEW` to a writable directory **outside the checkout**.

```sh
python3 servants/mapper/import_kit.py inventory "$MAPZIP" "$REVIEW/source"
python3 servants/mapper/import_kit.py build "$MAPZIP" "$REVIEW/kit"
python3 servants/mapper/serve.py --kit "$REVIEW/kit" --port 8174
```

The inventory is optional for launch. Import once. On subsequent runs only the last command is needed. Open [World Mapper](http://127.0.0.1:8174/mapper/) locally. The server binds to loopback. It needs no internet connection. For a remote desktop use an SSH tunnel to that port. Stop the server with Ctrl C.

## Edit, play, return

1. Open the Mile Nine sample. **R** switches between the roof and the cutaway. **C** shows collision. The gold hex marks the player start.
2. Search for a drum or a tyre. Click its card, then click the ground. Press **V** to select. Drag the piece, change its properties or press Delete. Hold Alt for free placement. Space and drag pans. Wheel zooms around the pointer. **F** fits the map.
3. Brush terrain independently. Use **Ctrl Z** to undo a stroke. **Ctrl Shift Z** restores it. **S** chooses a new start hex.
4. **Save** keeps the map in this browser and port. **Open** lists those saves and the original sample. **Export** downloads a JSON file. Open → Import reads it on another installation with the same kit. New starts a blank hardpan yard. The draft is recovered on refresh.
5. **F5** starts the current document, including unsaved edits, with the Vault character. Click through the opening under the curved pipe. Walk back onto the road. Click the freight chest beside the tyres. **F5** returns to the editor. Move a piece and play again.

Playtest keeps its campaign storage in memory. Returning discards the play session. Changes to the map persist in the editor. Normal Act I remains available at the server's `/index.html`.
