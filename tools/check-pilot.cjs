// Run from repository root with @electric-sql/pglite installed for local testing.
const { PGlite } = require('@electric-sql/pglite');
const { btree_gist } = require('@electric-sql/pglite/contrib/btree_gist');
const assert = require('node:assert/strict');
const fs = require('node:fs');
async function check() {
  const db = new PGlite({extensions:{btree_gist}});
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
    CREATE PUBLICATION supabase_realtime;
    CREATE SCHEMA extensions; CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT NULL::uuid';
    SET search_path=public,extensions;
  `);
  for (const file of ['schema','pilot-permissions']) {
    await db.exec(fs.readFileSync('supabase/'+file+'.sql','utf8'));
  }
  const uid = '00000000-0000-4000-8000-000000000001';
  await db.query("INSERT INTO auth.users VALUES ($1,'test@example.org','{}')",[uid]);
  const book = () => db.query(`SELECT create_booking_intent($1,1::smallint,now()+interval '1 hour',
    now()+interval '2 hours','UTC','Sample','test@example.org',null,'Sample','Sample promotion for local database testing','Other',
    'https://example.org/img','Visit','https://example.org','Sample','{}') AS result`,[uid]);
  for (const role of ['anon','authenticated']) {
    await db.exec('SET ROLE '+role);
    await assert.rejects(book,/permission denied/);
    await db.exec('RESET ROLE');
  }
  await db.exec('SET ROLE service_role');
  const {bookingId,totalPaise} = (await book()).rows[0].result;
  assert.equal(totalPaise,900);
  await assert.rejects(book,/SLOT|OVERLAP/);
  await db.exec('RESET ROLE');
  await db.query("UPDATE bookings SET razorpay_order_id='order_test' WHERE id=$1",[bookingId]);
  const pay = () => db.query("SELECT confirm_booking_paid($1,'order_test','pay_test','sample','{}')",[bookingId]);
  await db.exec('SET ROLE authenticated');
  await assert.rejects(pay,/permission denied/);
  await db.exec('SET ROLE service_role');
  await pay();
  await pay();
  await db.exec('RESET ROLE');
  assert.equal((await db.query("SELECT * FROM payments WHERE status='paid'")).rows.length,1);
  assert.equal((await db.query("SELECT * FROM notifications WHERE type='booking_confirmed'")).rows.length,1);
  await db.close();
  console.log('Booking permissions, price, overlap and idempotent confirmation passed');
}
check().catch(error=>{console.error(error.message,error.where);process.exitCode=1});
