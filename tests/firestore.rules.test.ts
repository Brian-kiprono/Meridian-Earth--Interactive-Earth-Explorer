import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

describe('Firestore Security Rules Hardening Audit', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const rulesText = fs.readFileSync(rulesPath, 'utf-8');

  it('enforces rules_version 2 and global default-deny safety net', () => {
    expect(rulesText).toContain("rules_version = '2';");
    expect(rulesText).toContain('match /{document=**} {\n      allow read, write: if false;');
  });

  it('enforces verified user and owner isolation on every user resource', () => {
    expect(rulesText).toContain('request.auth.token.email_verified == true');
    expect(rulesText).toContain('request.auth.uid == userId');
    expect(rulesText).toContain('allow list: if false;');
    expect(rulesText).toContain('existing().ownerId == request.auth.uid');
  });

  it('enforces path ID hardening, strict keys, and server timestamps', () => {
    expect(rulesText).toContain('function isValidId(id)');
    expect(rulesText).toContain('data.keys().hasAll(');
    expect(rulesText).toContain('data.keys().hasOnly(');
    expect(rulesText).toContain('affectedKeys().hasOnly(');
    expect(rulesText).toContain('request.time');
    expect(rulesText).toContain('exists(/databases/$(database)/documents/users/$(userId)/collections/$(incoming().collectionId))');
  });
});
