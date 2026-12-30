// A plan a person can hold in their head, one for each Set. Found by tools/easyplan.mjs: it plays whole games against 3 Medium players and keeps what wins more.
// goal: the space to reach before stopping is worth a thought. before and after: the chance to fizzle to stop at, short of the goal and past it.
// buy: for rounds 1 to 3, 4 to 6, and 7 and 8, buy the first chip you can afford, then the next one that fits.
export const EASY={goal:[13,16,20],before:[.9,.6,.45],after:[.5,.4,.3],behind:.3,buy:{
  1:[['k1','p1','r1','o1'],['r4','r2','p1','b1','g2'],['r4','b2','g2','r1','p1']],
  2:[['k1','b2','p1','g1','o1'],['r4','y2','b1','k1'],['y4','r4','r2','b1','p1']],
  3:[['k1','b1','g2','r1'],['y4','y2','b1','k1'],['p1','y4','b4','y2','r2']],
  4:[['k1','b2','b1'],['y1','b2','r1','b1','k1'],['b4','y4','g4','y2','p1']],
  5:[['k1','y1','g1','r1'],['y1','b2','g2','r1'],['r4','y2','o6','b1','r1']],
  6:[['p1','g4','k1'],['g4','t1','r4','g1'],['g4','y2','b4','r4','y1']]}};
export const EASY_WIN={1:28,2:26,3:25,4:28,5:42,6:60},EASY_GAMES=8000;
