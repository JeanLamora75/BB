/** OpenJDK HashMap tree-bin insertion: signed spread hash, then identity
 * tie-break. Identity ranks are supplied by the caller, not tactical scores.
 */
type Node<T>={value:T;hash:number;rank:number;red:boolean;left:Node<T>|null;right:Node<T>|null;parent:Node<T>|null};
export function nativeTreeBinOrder<T>(entries:readonly T[],hash:(v:T)=>number,rank:(v:T)=>number,initialCount=entries.length):T[]{
 let root:Node<T>|null=null;
 const chain:Node<T>[]=[];
 const rotate=(p:Node<T>,left:boolean)=>{
  const q=(left?p.right:p.left)!;
  if(left){p.right=q.left;if(q.left)q.left.parent=p;q.left=p;}
  else{p.left=q.right;if(q.right)q.right.parent=p;q.right=p;}
  q.parent=p.parent;
  if(!p.parent)root=q;
  else if(p.parent.left===p)p.parent.left=q;else p.parent.right=q;
  p.parent=q;
 };
 if(!Number.isInteger(initialCount)||initialCount<0||initialCount>entries.length)throw new Error("invalid treeification count");
 for(const [index,value] of entries.entries()){
  let x:Node<T>={value,hash:hash(value)|0,rank:rank(value)|0,red:true,left:null,right:null,parent:null};
  if(!root){root=x;x.red=false;chain.push(x);continue;}
  let p:Node<T>=root;
  while(true){
   const left=x.hash<p.hash||(x.hash===p.hash&&x.rank<=p.rank);
   const child=left?p.left:p.right;
   if(child){p=child;continue;}
   if(left)p.left=x;else p.right=x;x.parent=p;break;
  }
  if(index<initialCount)chain.push(x);else chain.splice(chain.indexOf(p)+1,0,x);
  while(x.parent?.red){
   const parent:Node<T>=x.parent,g:Node<T>=parent.parent!;
   const left=g.left===parent,uncle=left?g.right:g.left;
   if(uncle?.red){parent.red=false;uncle.red=false;g.red=true;x=g;continue;}
   if((left&&parent.right===x)||(!left&&parent.left===x)){rotate(parent,left);x=parent;}
   const pp=x.parent!,gg=pp.parent!;pp.red=false;gg.red=true;rotate(gg,!left);
  }
  root!.red=false;
  if(index+1>=initialCount){const i=chain.indexOf(root!);if(i>0)chain.unshift(chain.splice(i,1)[0]!);}
 }
 return chain.map(n=>n.value);
}
