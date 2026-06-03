const fs = require('fs');
const path = require('path');
const fetch = global.fetch || require('node-fetch');
const FormData = require('form-data');
const filePath = path.join(process.cwd(), 'test-upload.txt');
fs.writeFileSync(filePath, 'hello upload');

(async () => {
  try {
    const registerData = { name: 'TestUser', email: `testuser${Date.now()}@example.com`, password: 'password123' };
    let res = await fetch('http://127.0.0.1:5000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(registerData)
    });
    console.log('register', res.status);
    console.log('register body', await res.text());

    res = await fetch('http://127.0.0.1:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: registerData.email, password: registerData.password })
    });
    console.log('login', res.status);
    const loginJson = await res.json();
    console.log('login body', loginJson);
    const token = loginJson.token;

    const form = new FormData();
    form.append('title', 'test file');
    form.append('content', 'uploading');
    form.append('media', fs.createReadStream(filePath));

    res = await fetch('http://127.0.0.1:5000/api/posts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form
    });
    console.log('upload status', res.status);
    console.log('upload body', await res.text());
  } catch (err) {
    console.error('ERROR', err);
  }
})();
