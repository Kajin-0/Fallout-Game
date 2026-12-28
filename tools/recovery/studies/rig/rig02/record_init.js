// Capture-only driver. Keep the game's callback, feed it exact sixty-hertz
// timestamps and allow normal browser work (fonts, loading, layout).
(()=>{
 const native=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>{
   if(fn.name==='frame'&&window.PumpRig){window.yardFrame=fn;return 1}
   return native(fn);
 };
})();
