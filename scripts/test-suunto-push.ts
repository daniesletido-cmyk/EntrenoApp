import { getSuuntoConnectionStatus, pushSessionToSuunto } from '../src/lib/suunto-cloud';
import { buildStructuredWorkoutForSession, buildStructuredWorkoutFitBuffer } from '../src/lib/suunto-workout-builder';
import { getSessionById } from '../src/lib/repo/sessions';
import * as fs from 'fs';

async function main() {
  const status = await getSuuntoConnectionStatus();
  console.log('Suunto status:', JSON.stringify(status, null, 2));

  const session = getSessionById(507);
  if (!session) {
    console.log('Session 507 not found');
    return;
  }
  console.log('Session 507:', session.date, session.planned_code);

  const built = buildStructuredWorkoutForSession(session);
  console.log('Built workout steps:', built.steps.length);
  built.steps.forEach((st, i) => console.log(`  Step ${i+1}: [${st.phase}] ${st.label} (${st.durationType}: ${st.durationValue})`));

  // Also write .fit buffer to file so user can load it or upload it if needed
  const fitBuf = buildStructuredWorkoutFitBuffer(session);
  fs.writeFileSync('c:/Users/danie/Desktop/2026-11-27_CrossFit_Open_Box_Zero_Impact.fit', Buffer.from(fitBuf));
  console.log('Saved .fit file to Desktop: 2026-11-27_CrossFit_Open_Box_Zero_Impact.fit (' + fitBuf.byteLength + ' bytes)');

  try {
    const res = await pushSessionToSuunto(507);
    console.log('Push result:', JSON.stringify(res, null, 2));
  } catch (err: any) {
    console.log('Push error:', err.message);
  }
}

main().catch(console.error);
