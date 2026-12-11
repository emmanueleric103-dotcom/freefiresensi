
// PATCH: orders now send token in BOTH header and body (header stripping fix)
// This file is loaded AFTER the main app.js and overrides the checkout fetch if needed.
// If your main app.js already sends body token, this is harmless.
(function(){
  const origFetch = window.fetch;
  window.fetch = function(url, opts={}){
    try{
      if(typeof url==='string' && url.includes('/api/orders') && opts.method==='POST'){
        const tok = localStorage.getItem('hefge_token');
        if(tok){
          let b={}; try{ b=JSON.parse(opts.body||'{}'); }catch{}
          if(!b.token) b.token=tok;
          opts={...opts, body: JSON.stringify(b)};
          opts.headers={...(opts.headers||{}), Authorization:'Bearer '+tok};
        }
      }
      if(typeof url==='string' && url.includes('/api/payments/initiate') && opts.method==='POST'){
        const tok = localStorage.getItem('hefge_token');
        if(tok){
          let b={}; try{ b=JSON.parse(opts.body||'{}'); }catch{}
          if(!b.token) b.token=tok;
          opts={...opts, body: JSON.stringify(b)};
          opts.headers={...(opts.headers||{}), Authorization:'Bearer '+tok};
        }
      }
    }catch{}
    return origFetch(url, opts);
  };
  console.log('[HEFGE] token-in-body patch active');
})();
