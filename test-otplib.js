import { generateSecret, generateURI, verify, TOTP } from 'otplib';
const secret = generateSecret();
console.log(secret);
const uri = generateURI({ secret, accountName: 'test', issuer: 'test' });
console.log(uri);
const token = new TOTP({ secret }).generate();
console.log(token);
console.log(verify({ token, secret }));
