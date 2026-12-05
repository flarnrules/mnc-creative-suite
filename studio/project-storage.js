'use strict';
// Browser-only durable project storage. One atomic snapshot per edition/path.
// The legacy localStorage snapshot is deliberately left intact for recovery.
globalThis.MNC_PROJECT_STORAGE=(()=>{
  const databaseName='mnc-creative-suite-projects',storeName='projects';
  let dbPromise;
  function open(){
    if(dbPromise)return dbPromise;
    dbPromise=new Promise((resolve,reject)=>{
      if(!globalThis.indexedDB){reject(new Error('IndexedDB is unavailable'));return;}
      const request=indexedDB.open(databaseName,1);
      request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(storeName))request.result.createObjectStore(storeName);};
      request.onerror=()=>reject(request.error||new Error('Could not open project storage'));
      request.onblocked=()=>reject(new Error('Project storage is blocked by another tab'));
      request.onsuccess=()=>{
        const db=request.result;
        db.onversionchange=()=>{db.close();dbPromise=null;};
        resolve(db);
      };
    }).catch(error=>{dbPromise=null;throw error;});
    return dbPromise;
  }
  async function read(key){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(storeName,'readonly'),request=tx.objectStore(storeName).get(key);
      tx.oncomplete=()=>resolve(request.result??null);
      tx.onabort=()=>reject(tx.error||new Error('Project read aborted'));
      tx.onerror=()=>reject(tx.error||request.error||new Error('Project read failed'));
    });
  }
  async function write(key,project,activeCardId){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(storeName,'readwrite');
      tx.oncomplete=()=>resolve();
      tx.onabort=()=>reject(tx.error||new Error('Project save aborted'));
      tx.onerror=()=>reject(tx.error||new Error('Project save failed'));
      try{tx.objectStore(storeName).put({project,activeCardId,savedAt:Date.now()},key);}
      catch(error){try{tx.abort();}catch{}reject(error);}
    });
  }
  return {read,write};
})();