import axios from 'axios';
import fs from 'fs';

async function test() {
  try {
    const imageBuffer = Buffer.from('hello world');
    const formData = new FormData();
    formData.append('image', new Blob([new Uint8Array(imageBuffer)]), 'scan.png');
    
    const response = await axios.post(`http://localhost:5000/api/scanner/demo/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    console.log(response.data);
  } catch (err: any) {
    console.error(err.response?.data || err.message);
  }
}
test();
