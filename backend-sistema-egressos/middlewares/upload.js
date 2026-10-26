const multer = require('multer');

const upload = multer({ storage: multer.memoryStorage() });

console.log(typeof upload.single, Object.keys(upload));
module.exports = upload;