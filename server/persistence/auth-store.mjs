import { randomUUID } from 'node:crypto';
import { transaction } from './postgres.mjs';

export function postgresAuthStore(pool) {
  return {
    async register(email, hash) {
      await pool.query('INSERT INTO bb_game.accounts(id,email,password_hash) VALUES ($1,$2,$3) ON CONFLICT(email) DO NOTHING', [randomUUID(),email,hash]);
    },
    async findAccount(email) {
      const { rows } = await pool.query('SELECT id,email,password_hash FROM bb_game.accounts WHERE email=$1', [email]);
      return rows[0] ?? null;
    },
    async createSession(accountId, expectedHash, tokenHash) {
      return transaction(pool, async db => {
        const { rows: [a] } = await db.query('SELECT password_hash FROM bb_game.accounts WHERE id=$1 FOR UPDATE', [accountId]);
        if (!a || a.password_hash !== expectedHash) return false;
        await db.query('DELETE FROM bb_game.sessions WHERE account_id=$1 AND expires_at<=now()', [accountId]);
        await db.query("INSERT INTO bb_game.sessions(token_hash,account_id,expires_at) VALUES ($1,$2,now()+interval '168 hours')", [tokenHash,accountId]);
        await db.query('UPDATE bb_game.accounts SET last_login_at=now(), last_activity_at=now() WHERE id=$1',[accountId]);
        return true;
      });
    },
    async activity(accountId) {
      await pool.query("UPDATE bb_game.accounts SET last_activity_at=now() WHERE id=$1 AND (last_activity_at IS NULL OR last_activity_at<=now()-interval '5 minutes')",[accountId]);
    },
    async session(tokenHash) {
      const { rows } = await pool.query(`SELECT a.id AS account_id,a.email,a.email_verified_at,m.id AS manager_id,
        c.id AS club_id,c.name AS club_name,c.initialized_at
        FROM bb_game.sessions s JOIN bb_game.accounts a ON a.id=s.account_id
        LEFT JOIN bb_game.managers m ON m.account_id=a.id LEFT JOIN bb_game.clubs c ON c.manager_id=m.id
        WHERE s.token_hash=$1 AND s.expires_at>now()`, [tokenHash]);
      return rows[0] ?? null;
    },
    async revoke(tokenHash) { await pool.query('DELETE FROM bb_game.sessions WHERE token_hash=$1', [tokenHash]); },
    async createReset(accountId, tokenHash) {
      return transaction(pool, async db => {
        const { rows } = await db.query('SELECT id FROM bb_game.accounts WHERE id=$1 FOR UPDATE', [accountId]);
        if (!rows.length) return false;
        await db.query('DELETE FROM bb_game.password_reset_tokens WHERE account_id=$1', [accountId]);
        await db.query("INSERT INTO bb_game.password_reset_tokens(token_hash,account_id,expires_at) VALUES ($1,$2,now()+interval '30 minutes')", [tokenHash,accountId]);
        return true;
      });
    },
    async resetPassword(tokenHash, newHash) {
      return transaction(pool, async db => {
        const { rows: [r] } = await db.query('SELECT account_id FROM bb_game.password_reset_tokens WHERE token_hash=$1 AND expires_at>now()', [tokenHash]);
        if (!r) return false;
        await db.query('SELECT id FROM bb_game.accounts WHERE id=$1 FOR UPDATE', [r.account_id]);
        const consumed = await db.query('DELETE FROM bb_game.password_reset_tokens WHERE token_hash=$1 AND expires_at>now() RETURNING account_id', [tokenHash]);
        if (!consumed.rowCount) return false;
        await db.query('UPDATE bb_game.accounts SET password_hash=$2 WHERE id=$1', [r.account_id,newHash]);
        await db.query('DELETE FROM bb_game.sessions WHERE account_id=$1', [r.account_id]);
        await db.query('DELETE FROM bb_game.password_reset_tokens WHERE account_id=$1', [r.account_id]);
        return true;
      });
    },
  };
}
