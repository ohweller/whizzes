// Made by tools/make-puzzles.mjs. Real positions from bot games in Sets 1 to 4, 4 players, no event cards.
// Each was played to the end `times` times both ways. pts = how many more points the better choice ended with, margin = its margin of error.
export const PUZZLES=[
  {"set":2,"round":1,"start":0,"pos":6,"pot":["w1","w1","o1","w2","w1"],"bag":["g1","w1","w2","w3"],"limit":7,"best":"draw","pts":2,"margin":0.5,"times":800},
  {"set":3,"round":1,"start":0,"pos":8,"pot":["o1","w1","g1","w1","w1","w3"],"bag":["w1","w2","w2"],"limit":7,"best":"stop","pts":2.4,"margin":0.5,"times":800},
  {"set":2,"round":1,"start":0,"pos":7,"pot":["g1","w1","w2","o1","w2"],"bag":["w1","w1","w1","w3"],"limit":7,"best":"draw","pts":2.4,"margin":0.4,"times":800},
  {"set":3,"round":1,"start":0,"pos":7,"pot":["o1","w2","w1","w1","g1","w1"],"bag":["w1","w2","w3"],"limit":7,"best":"draw","pts":2,"margin":0.5,"times":800},
  {"set":2,"round":1,"start":0,"pos":7,"pot":["w1","w1","w1","w2","w2"],"bag":["g1","o1","w1","w3"],"limit":7,"best":"draw","pts":2.1,"margin":0.5,"times":800},
  {"set":3,"round":1,"start":0,"pos":7,"pot":["g1","w2","o1","w1","w1","w1"],"bag":["w1","w2","w3"],"limit":7,"best":"draw","pts":1.8,"margin":0.5,"times":800},
  {"set":2,"round":1,"start":0,"pos":7,"pot":["w1","w1","w1","o1","w1","w2"],"bag":["g1","w2","w3"],"limit":7,"best":"draw","pts":1.1,"margin":0.5,"times":800},
  {"set":2,"round":1,"start":0,"pos":8,"pot":["w2","o1","w1","w1","w3"],"bag":["g1","w1","w1","w2"],"limit":7,"best":"stop","pts":2.7,"margin":0.5,"times":800},
  {"set":1,"round":2,"start":1,"pos":10,"pot":["w2","w1","w3","b1","g1","w1"],"bag":["g1","o1","w1","w1","w2"],"limit":7,"best":"stop","pts":1.4,"margin":0.4,"times":800},
  {"set":3,"round":2,"start":1,"pos":12,"pot":["w1","w1","b1","w1","w3","r1"],"bag":["g1","o1","w1","w2","w2"],"limit":7,"best":"stop","pts":1.6,"margin":0.5,"times":800},
  {"set":3,"round":2,"start":2,"pos":10,"pot":["w1","o1","g1","w2","w1","b1","w1"],"bag":["r1","w1","w2","w3"],"limit":7,"best":"draw","pts":1.8,"margin":0.5,"times":800},
  {"set":3,"round":2,"start":1,"pos":6,"pot":["w1","w2","w1","w1"],"bag":["b1","g1","o1","r1","w1","w2","w3"],"limit":7,"best":"draw","pts":1.9,"margin":0.5,"times":800},
  {"set":4,"round":2,"start":2,"pos":12,"pot":["g1","w1","w1","b1","o1","w2","w3"],"bag":["g1","w1","w1","w2"],"limit":7,"best":"stop","pts":1.3,"margin":0.6,"times":800},
  {"set":4,"round":2,"start":0,"pos":9,"pot":["w1","w1","o1","w2","g1","w3"],"bag":["b1","g1","w1","w1","w2"],"limit":7,"best":"stop","pts":1.1,"margin":0.5,"times":800},
  {"set":1,"round":2,"start":1,"pos":8,"pot":["w1","w3","w1","g1","w1"],"bag":["b1","g1","o1","w1","w2","w2"],"limit":7,"best":"stop","pts":2.4,"margin":0.4,"times":800},
  {"set":1,"round":2,"start":1,"pos":10,"pot":["w1","w1","g1","w3","g1","w2"],"bag":["b1","o1","o1","w1","w1","w2"],"limit":7,"best":"stop","pts":0.9,"margin":0.4,"times":800},
  {"set":4,"round":3,"start":2,"pos":10,"pot":["r1","w2","w1","b1","w2"],"bag":["g1","g1","g1","o1","w1","w1","w1","w3"],"limit":7,"best":"draw","pts":3.5,"margin":0.5,"times":800},
  {"set":4,"round":3,"start":3,"pos":15,"pot":["g1","w1","b1","b1","w3","w1","y1","w2"],"bag":["g1","o1","w1","w1","w2"],"limit":7,"best":"stop","pts":1.8,"margin":0.5,"times":800},
  {"set":1,"round":3,"start":2,"pos":15,"pot":["w1","b1","w1","y1","w2","o1","g1","o1","w3"],"bag":["g1","w1","w1","w2"],"limit":7,"best":"stop","pts":2.1,"margin":0.4,"times":800},
  {"set":1,"round":4,"start":3,"pos":11,"pot":["y1","w1","w1","g1","w2","w2"],"bag":["b1","b1","b1","g1","g1","o1","w1","w1","w3"],"limit":7,"best":"draw","pts":1.6,"margin":0.4,"times":800},
  {"set":2,"round":4,"start":2,"pos":9,"pot":["w2","g1","w1","w1","w2"],"bag":["b1","g1","g1","o1","r1","r1","r2","w1","w1","w3"],"limit":7,"best":"draw","pts":1.7,"margin":0.4,"times":800},
  {"set":1,"round":4,"start":3,"pos":15,"pot":["b1","w1","g1","g1","w2","w1","b2","w3"],"bag":["b1","g1","o1","w1","w1","w2","y1"],"limit":7,"best":"stop","pts":0.9,"margin":0.4,"times":800},
  {"set":4,"round":5,"start":2,"pos":10,"pot":["w2","w3","g1","b1","w1"],"bag":["b1","b1","g1","g1","o1","w1","w1","w1","w2","y1","y1","y2"],"limit":7,"best":"draw","pts":1.4,"margin":0.4,"times":800},
  {"set":4,"round":8,"start":2,"pos":23,"pot":["y4","b1","w1","y2","w3","w2","y1","w1"],"bag":["b1","b1","b1","b2","g1","g1","g1","g1","o1","o1","r1","w1","w1","w1","w2","y1","y4"],"limit":7,"best":"stop","pts":1,"margin":0.2,"times":800}
];
