import axios from 'axios';
import fs from 'fs';

async function test() {
  try {
    const aiUrl = 'http://10.194.18.101:5173/api/scanner'; // Using LAN IP!
    const resSession = await axios.post(`${aiUrl}/session`);
    const sessionId = resSession.data.data.sessionId;
    console.log('Session ID:', sessionId);

    const imageBuffer = fs.readFileSync('../ai-service/test.jpg');
    const formData = new FormData();
    formData.append('image', new Blob([new Uint8Array(imageBuffer)]), 'scan.jpg');
    
    const response = await axios.post(`${aiUrl}/${sessionId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    console.log('Upload Response:', response.data);
  } catch (err: any) {
    console.error(err.response?.data || err.message);
  }
}
test();
