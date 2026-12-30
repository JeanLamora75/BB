/** Insertion-only Java-style tree bucket. The linked iteration chain is not
 * an in-order tree traversal. Hashes are signed, spread hashes; ranks model
 * the identity tie-break independently from tactical/path scores.
 */
export type TreeEntry<T>={value:T;hash:number;rank:number};
type Node<T>=TreeEntry<T>&{red:boolean;left:Node<T>|null;right:Node<T>|null;parent:Node<T>|null};
export class NativeTreeBin<T>{
 private root:Node<T>|null=null;
 private chain:Node<T>[]=[];
 constructor(entries:readonly TreeEntry<T>[]){
  for(const entry of entries)this.insert(entry,false);
  this.moveRootToFront();
 }
 private rotate(p:Node<T>,left:boolean){
  const q=(left?p.right:p.left)!;
  if(left){p.right=q.left;if(q.left)q.left.parent=p;q.left=p;}
  else{p.left=q.right;if(q.right)q.right.parent=p;q.right=p;}
  q.parent=p.parent;
  if(!p.parent)this.root=q;
  else if(p.parent.left===p)p.parent.left=q;else p.parent.right=q;
  p.parent=q;
 }
 private moveRootToFront(){
  if(!this.root)return;
  const i=this.chain.indexOf(this.root);
  if(i>0)this.chain.unshift(this.chain.splice(i,1)[0]!);
 }
 private insert(entry:TreeEntry<T>,linked:boolean){
  let x:Node<T>={...entry,red:true,left:null,right:null,parent:null};
  if(!this.root){this.root=x;x.red=false;this.chain.push(x);return;}
  let p:Node<T>=this.root;
  while(true){
   const left=x.hash<p.hash||(x.hash===p.hash&&x.rank<=p.rank);
   const child=left?p.left:p.right;
   if(child){p=child;continue;}
   if(left)p.left=x;else p.right=x;x.parent=p;break;
  }
  if(linked)this.chain.splice(this.chain.indexOf(p)+1,0,x);else this.chain.push(x);
  while(x.parent?.red){
   const parent:Node<T>=x.parent,g:Node<T>=parent.parent!;
   const left=g.left===parent,uncle=left?g.right:g.left;
   if(uncle?.red){parent.red=false;uncle.red=false;g.red=true;x=g;continue;}
   if((left&&parent.right===x)||(!left&&parent.left===x)){this.rotate(parent,left);x=parent;}
   const pp=x.parent!,gg=pp.parent!;pp.red=false;gg.red=true;this.rotate(gg,!left);
  }
  this.root!.red=false;
  if(linked)this.moveRootToFront();
 }
 add(entry:TreeEntry<T>){this.insert(entry,true);}
 entries():readonly TreeEntry<T>[]{return this.chain;}
}
export function nativeTreeBinOrder<T>(entries:readonly T[],hash:(v:T)=>number,rank:(v:T)=>number,initialCount=entries.length):T[]{
 if(!Number.isInteger(initialCount)||initialCount<0||initialCount>entries.length)throw new Error("invalid treeification count");
 const facts=entries.map(value=>({value,hash:hash(value)|0,rank:rank(value)|0}));
 const tree=new NativeTreeBin(facts.slice(0,initialCount));
 for(const entry of facts.slice(initialCount))tree.add(entry);
 return tree.entries().map(e=>e.value);
}
