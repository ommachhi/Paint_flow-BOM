import http from 'node:http';

http.get('http://localhost:5000/uploads/royale_interior_emulsion.png', (res) => {
  console.log('Status Code:', res.statusCode);
  console.log('Headers:', res.headers);
  res.resume();
}).on('error', (e) => {
  console.error('Error:', e.message);
});
