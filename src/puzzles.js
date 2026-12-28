// Made by tools/make-puzzles.mjs. Real positions from bot games in Sets 1 to 4, 4 players, no event cards.
// Each was played to the end `times` times both ways. pts = how many more points the better choice ended with, margin = its margin of error.
export const PUZZLES=[
  {"set":2,"round":1,"start":0,"pos":7,"pot":["g1","w2","w3","w1"],"bag":["o1","w1","w1","w1","w2"],"limit":7,"best":"draw","pts":3.5,"margin":1.2,"times":100},
  {"set":3,"round":1,"start":0,"pos":8,"pot":["w1","g1","w3","w1","o1","w1"],"bag":["w1","w2","w2"],"limit":7,"best":"stop","pts":3.8,"margin":1.4,"times":100},
  {"set":1,"round":1,"start":0,"pos":8,"pot":["w3","w1","g1","w1","w1","o1"],"bag":["w1","w2","w2"],"limit":7,"best":"stop","pts":2.7,"margin":1.3,"times":100},
  {"set":4,"round":3,"start":1,"pos":10,"pot":["g1","w3","g1","w1","w2","r1"],"bag":["b1","g1","o1","w1","w1","w1","w2"],"limit":7,"best":"draw","pts":4,"margin":1.6,"times":100}
];
