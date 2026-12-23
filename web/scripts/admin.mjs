// Makes an existing account an admin: npm run admin -- 0901234567 [--live]
import { spawnSync } from 'node:child_process';
const phone = process.argv[2], live = process.argv.includes('--live');
if (!/^0\d{9}$/.test(phone || '')) { console.error('Ghi số điện thoại đã đăng ký, ví dụ: npm run admin -- 0901234567'); process.exit(1); }
const r = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'DB', live ? '--remote' : '--local', '--json', '--command', `UPDATE users SET role = 'admin' WHERE phone = '${phone}' RETURNING name`], { encoding: 'utf8' });
if (r.status) { console.error(r.stderr || r.stdout); process.exit(1); }
const name = JSON.parse(r.stdout)[0]?.results?.[0]?.name;
console.log(name ? `${name} (${phone}) giờ là quản trị viên.` : 'Chưa có tài khoản với số này. Đăng ký trên web trước.');
process.exit(name ? 0 : 1);
