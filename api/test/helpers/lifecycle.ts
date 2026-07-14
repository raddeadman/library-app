import { beforeEach } from 'bun:test';
import { resetDb, seedRoles } from './factories';

export function withFreshDb() {
  beforeEach(async () => {
    await resetDb();
    await seedRoles();
  });
}
