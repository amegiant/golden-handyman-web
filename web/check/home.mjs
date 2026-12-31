const home = await (await fetch("http://127.0.0.1:3000/")).text();
const times = words => home.split(words).length - 1;
for (const words of [
  '<p class="gh-lead">Looking for a handyman in Denver? We patch drywall, mount TVs, assemble furniture and handle repairs in homes, rentals, offices and shops. Send photos or a list of jobs for an estimate.</p>',
  "<h2>Handyman services for Denver area homes and businesses</h2>",
  "<p>Tim Golden Hands is a Denver handyman company with 10 years of experience and 8,000+ clients. Our workmanship is guaranteed for up to 1 year, depending on the job.</p>",
  "Need a drywall patch, a TV mounted", "Meaningful improvements.",
]) console.log(times(words), words.slice(0, 60));
console.log("h1", /<h1>Handyman Services\s*<br\s*\/?><em>in Denver<\/em><\/h1>/.test(home), /<h1[\s\S]{0,120}/.exec(home)?.[0]);
let sheet = "";
for (const match of home.matchAll(/<link\b[^>]*\bhref="(\/[^"]+\.css[^"]*)"/g)) sheet += await (await fetch("http://127.0.0.1:3000" + match[1])).text();
console.log("css", /\.gh-home-coverage p\s*\+\s*p\s*\+\s*p/.test(sheet));
