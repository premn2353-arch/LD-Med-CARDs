import 'dotenv/config';
import { connectDatabase } from '../config/database.ts';
import { seedSyntheticDemoData } from './seedData.ts';

async function run() {
  const { engine } = await connectDatabase();
  console.log(`[Seed] Connected using engine: ${engine}`);
  const result = await seedSyntheticDemoData(true);
  console.log(`[Seed] ${result.message}`);
  process.exit(0);
}

run().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
