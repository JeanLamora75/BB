// Process-wide serialization of native reference writes and confirmation through COMMIT.
let tail=Promise.resolve();
export function withGenerationReferenceLock(work){
 const task=tail.then(work);
 tail=task.catch(()=>{});
 return task;
}
