/**
 * One touch of the sculpting brush (see `sculpt.html`): which body (0 woman, 1 man), where on the unposed figure,
 * how wide, and how far the skin is pushed out (or in, if negative). Touches are places in space, not corner
 * numbers, so they stay where they are when the code that shapes the body changes.
 */
export type Dab=[body:number,x:number,y:number,z:number,radius:number,depth:number];


/** Whether this is a well-formed list of touches: checked before one is written to the project. */
export function areDabs(list:unknown):list is Dab[]{
  return Array.isArray(list)&&list.length<=20000&&list.every(d=>Array.isArray(d)&&d.length===6
    &&d.every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<10)&&(d[0]===0||d[0]===1)&&d[4]>0);
}
