const express = require('express');
const app = express();

app.get('/api/test', (req, res) => {
    res.json({ message: 'API is working' });
});

app.listen(5001, () => {
    console.log('Test server running on port 5001');
});