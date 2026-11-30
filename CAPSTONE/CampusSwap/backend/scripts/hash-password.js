const bcrypt = require('bcryptjs');

async function main() {
  const password = process.argv[2];
  if (!password || password.length < 8) {
    console.error('Usage: node scripts/hash-password.js "AtLeast8Characters"');
    process.exit(1);
  }
  console.log(await bcrypt.hash(password, 12));
}
main();
