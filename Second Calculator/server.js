const http = require('node:http');
const fs = require('node:fs');
const calculate = require('./calculate');
const files = {'/':'index.html','/index.html':'index.html','/style.css':'style.css','/calculate.js':'calculate.js','/app.js':'app.js'};
http.createServer((req,res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/calculate') {
    res.setHeader('Content-Type','application/json');
    try {
      res.end(JSON.stringify({result:calculate(url.searchParams.get('q') || '')}));
    } catch (error) {
      res.writeHead(400);
      res.end(JSON.stringify({error:error.message}));
    }
    return;
  }
  const file = files[url.pathname];
  if (!file) return res.writeHead(404).end();
  res.setHeader('Content-Type',({'js':'text/javascript','css':'text/css','html':'text/html'})[file.split('.')[1]]+'; charset=utf-8');
  fs.createReadStream(__dirname+'/'+file).pipe(res);
}).listen(3000,'127.0.0.1',()=>console.log('Open http://127.0.0.1:3000'));
