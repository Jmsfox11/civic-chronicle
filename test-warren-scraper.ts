import { SwagitScraper } from './server/scraper';

const scraper = new SwagitScraper();

async function testWarrenCounty() {
  console.log('\n=== Testing Warren County View 180 ===\n');
  
  const meetings = await scraper.fetchMeetingList(
    'https://warrencountyva.new.swagit.com',
    '180',
    30
  );
  
  console.log(`\nFound ${meetings.length} total meetings:\n`);
  
  meetings.forEach((m, i) => {
    console.log(`${i+1}. ${m.title}`);
    console.log(`   Date: ${m.date.toLocaleDateString()}`);
    console.log(`   Video ID: ${m.swagitVideoId}\n`);
  });
  
  console.log('\n=== Testing Title Filters ===\n');
  
  const filters = [
    { name: 'Board of Supervisors', filter: 'Supervisors !Work !Planning' },
    { name: 'Work Sessions', filter: 'Work Session' },
    { name: 'Planning Commission', filter: 'Planning Commission' },
  ];
  
  for (const { name, filter } of filters) {
    const filtered = await scraper.fetchMeetingList(
      'https://warrencountyva.new.swagit.com',
      '180',
      30,
      filter
    );
    console.log(`${name} (filter: "${filter}"): ${filtered.length} meetings`);
    filtered.slice(0, 3).forEach(m => console.log(`  - ${m.title}`));
    console.log();
  }
}

testWarrenCounty().catch(console.error);
