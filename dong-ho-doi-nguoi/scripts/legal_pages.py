"""Legal pages: terms, privacy, contact, licenses. Imported by pages.py."""

OPERATOR = 'Ashclock is operated by its founder in Vietnam ("we"). Reach us through the <a href="/contact">contact form</a>.'

def build(page):
    page('terms.html', 'Terms of Service · Ashclock', 'Terms', 'you', 'Terms of service, refunds and complaints for Ashclock.', '''
<main class="small legal" style="gap:26px">
  <p class="dim">Version 2026-12-05. ''' + OPERATOR + '''</p>
  <section><h2>1. What Ashclock is</h2><p>A personal reminder tool: a countdown, a lifespan estimate from your habits, a task list with alarms and a leaderboard. The estimate is statistical, based on published population studies. It is not medical advice, a diagnosis or a prediction about you. Talk to a doctor about your health. If you are struggling, contact a local crisis line or emergency services.</p></section>
  <section><h2>2. Who can use it</h2><p>You must be 16 or older to create an account.</p></section>
  <section><h2>3. Your account</h2><ul><li>Keep your password private. You are responsible for what happens under your account.</li><li>Leaderboard display names must not impersonate anyone or contain hate, harassment or illegal content. We may remove them.</li><li>We may suspend accounts used for abuse, payment fraud or anything illegal.</li></ul></section>
  <section id="premium"><h2>4. Premium, price and cancellation</h2><ul>
    <li>New accounts get every feature free for 3 days. No card is needed for the trial.</li>
    <li>Premium costs 24,000 VND per 30 days, bought for 1, 3, 6 or 12 months at a time. The price is shown before you pay.</li>
    <li>There is no automatic renewal, so there is nothing to cancel: Premium simply ends when the period you paid for ends. We never charge you again without a new purchase.</li>
    <li>Payments are processed by payOS (bank QR) and VNPAY (Visa / Mastercard). We never receive or store card details.</li></ul></section>
  <section id="refunds"><h2>5. Refunds</h2><ul>
    <li>Changed your mind: full refund if you ask within 7 days of your first purchase.</li>
    <li>Charged but Premium did not activate within 24 hours: we activate it or refund in full.</li>
    <li>Charged twice for one order: the extra charge is refunded.</li>
    <li>Ask through the <a href="/contact?topic=refund">contact form</a>. Refunds go back to the original payment method within 7 working days of approval.</li></ul></section>
  <section id="complaints"><h2>6. Complaints</h2><p>Send complaints through the <a href="/contact?topic=complaint">contact form</a>. We reply within 3 working days and aim to resolve within 15 days. If you are not satisfied, you may contact the consumer protection authority in your country.</p></section>
  <section><h2>7. Content and AI</h2><p>Parts of the text and code of Ashclock were drafted with the help of AI tools and reviewed by us. Lifespan figures come from the studies cited next to each factor, not from AI.</p></section>
  <section><h2>8. Liability</h2><p>Ashclock is provided as is. To the extent the law allows, we are not liable for decisions you make based on an estimate, for missed alarms, or for indirect losses. Nothing here limits rights you have under consumer protection law.</p></section>
  <section><h2>9. Changes and law</h2><p>We announce material changes in the app before they apply. These terms are governed by the laws of Vietnam, without removing protections your own country gives you as a consumer.</p></section>
</main>
''', 'M.boot();')

    page('privacy.html', 'Privacy Policy · Ashclock', 'Privacy', 'you', 'What Ashclock collects, why, for how long, and your rights.', '''
<main class="small legal" style="gap:26px">
  <p class="dim">Version 2026-12-05. ''' + OPERATOR + '''</p>
  <section><h2>Short version</h2><ul>
    <li>Without an account, nothing you enter leaves your device.</li>
    <li>With an account we store your email, health profile, tasks and hours, encrypted, only to run Ashclock for you.</li>
    <li>We do not sell your data. Google ads load only if you say yes.</li>
    <li>You can download or delete everything at any time under You.</li></ul></section>
  <section><h2>What we collect</h2><ul>
    <li><b>Account</b>: email, password (stored only as a one-way hash), optional name, the date you accepted these terms.</li>
    <li><b>Health profile</b>: birth date, sex, height, weight, exercise, sitting, sleep, smoking, alcohol, screen time and the conditions you tick. This is sensitive (special category) data.</li>
    <li><b>Your content</b>: tasks, Hours entries, leaderboard display name.</li>
    <li><b>Payments</b>: order number, amount, period, status and the provider reference. Never card or bank details.</li>
    <li><b>Messages</b> you send through the contact form.</li>
    <li><b>Technical</b>: our hosting provider processes IP addresses and request logs to deliver and protect the service.</li></ul></section>
  <section><h2>Why, and on what basis</h2><ul>
    <li>Your account, sync and Premium: to perform our contract with you.</li>
    <li>Health profile: your explicit consent, given when you create an account (GDPR art. 9(2)(a); Vietnam Decree 13/2023). Withdraw it any time by clearing your profile or deleting your account.</li>
    <li>Payment records: legal obligations (accounting and tax).</li>
    <li>Security and abuse prevention: our legitimate interest.</li>
    <li>Ads: your consent.</li></ul></section>
  <section id="ads"><h2>Ads and cookies</h2><p>Ashclock uses browser storage only for what the app needs: your session cookie, your local data and your choices. Free users may see ads from Google AdSense. Google ad code and cookies load only after you tap "Allow". If you tap "No thanks", or your browser sends a Global Privacy Control signal, they never load. Change your choice under You, Ad privacy choices. Premium shows no ads. See <a href="https://policies.google.com/technologies/ads" rel="noopener">how Google uses data for ads</a>.</p></section>
  <section><h2>Who processes data for us</h2><ul>
    <li>Vercel Inc.: hosting and encrypted storage. Servers in Singapore, company in the USA.</li>
    <li>payOS and VNPAY: payments, in Vietnam, only when you pay.</li>
    <li>Google: ads and fonts, only as described above.</li></ul>
    <p>Some of these are outside your country. We rely on their contractual safeguards for international transfers.</p></section>
  <section><h2>How long we keep it</h2><ul>
    <li>Account, profile, tasks and hours: until you delete your account. Deletion removes them immediately.</li>
    <li>Payment records: 10 years, as accounting law requires, with your email removed after account deletion.</li>
    <li>Contact messages: up to 2 years.</li></ul></section>
  <section><h2>Security</h2><p>All connections use HTTPS. Stored data is encrypted with AES-256. Passwords are hashed with scrypt and cannot be read by anyone, including us. Only the operator can open the admin tools.</p></section>
  <section id="rights"><h2>Your rights</h2>
    <p>Wherever you live, you can see your data (You, Download my data), correct it, delete it (You, Delete account), take it elsewhere, withdraw consent and object to processing. For anything else use the <a href="/contact?topic=privacy">contact form</a>. We answer within 30 days, or sooner where your law requires.</p>
    <p><b>EU and UK (GDPR)</b>: you may also complain to your data protection authority.</p>
    <p><b>California (CCPA/CPRA)</b>: we do not sell personal information. Showing Google ads may count as sharing; opt out under You, Ad privacy choices. We honour Global Privacy Control. We do not use sensitive personal information to infer characteristics about you, and we will not treat you differently for using these rights.</p>
    <p><b>Vietnam (Decree 13/2023 and the Personal Data Protection Law)</b>: you have the rights to be informed, to consent, access, withdraw consent, delete, restrict, receive, object and complain.</p></section>
  <section><h2>Children</h2><p>Ashclock is not for anyone under 16. If you believe a child created an account, tell us and we will delete it.</p></section>
  <section><h2>Changes</h2><p>We announce material changes in the app and, where needed, ask for your consent again.</p></section>
</main>
''', 'M.boot();')

    page('contact.html', 'Contact · Ashclock', 'Contact', 'you', 'Support, refunds, privacy requests and complaints.', '''
<main>
  <form id="f" novalidate style="display:flex;flex-direction:column;gap:14px">
    <div class="field"><span class="label">Topic</span><div class="seg" id="topics">
      <button type="button" data-t="support" aria-pressed="true">Support</button><button type="button" data-t="refund" aria-pressed="false">Refund</button>
      <button type="button" data-t="privacy" aria-pressed="false">Privacy</button><button type="button" data-t="complaint" aria-pressed="false">Complaint</button></div></div>
    <div class="field"><label class="label" for="email">Your email, so we can reply</label><input type="email" id="email" autocomplete="email"></div>
    <div class="field"><label class="label" for="msg">Message</label><textarea id="msg" rows="6" maxlength="4000" style="width:100%;background:transparent;color:var(--ink);border:1px solid var(--faint);padding:10px;font:inherit;font-size:16px"></textarea></div>
    <p class="err" id="err" role="alert"></p>
    <button class="btn red" type="submit" id="send">Send</button>
    <p class="dim small">We reply within 3 working days. Refund rules are in the <a href="/terms#refunds">Terms</a>; privacy rights are in the <a href="/privacy#rights">Privacy Policy</a>.</p>
  </form>
  <section id="done" hidden><p class="serif" style="font-size:26px">Received.</p><p class="dim small">Reference <span id="ticket"></span>. We will write to you.</p></section>
</main>
''', '''
M.boot().then(function (S) {
  var $ = M.$, topic = new URLSearchParams(location.search).get("topic") || "support";
  if (S.srv.user) $("email").value = S.srv.user.email;
  function seg() { document.querySelectorAll("#topics button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-t") === topic)); }); }
  $("topics").addEventListener("click", function (e) { var v = e.target.getAttribute("data-t"); if (v) { topic = v; seg(); } });
  seg();
  $("f").addEventListener("submit", function (e) {
    e.preventDefault(); $("send").disabled = true;
    M.api("contact", { method: "POST", body: { email: $("email").value, topic: topic, message: $("msg").value } }).then(function (x) {
      $("send").disabled = false;
      if (!x.ok) { $("err").textContent = x.j.error || "Could not send."; return; }
      $("f").hidden = true; $("done").hidden = false; $("ticket").textContent = x.j.ticket;
    });
  });
});
''')

    page('licenses.html', 'Licenses · Ashclock', 'Licenses', 'you', 'Fonts and open-source software used by Ashclock.', '''
<main class="small legal" style="gap:22px">
  <p class="dim">Every font, icon and library in Ashclock is our own work or used under a free licence that allows commercial use.</p>
  <section><h2>Fonts</h2><ul>
    <li>IM Fell English, by Igino Marini. SIL Open Font License 1.1.</li>
    <li>IBM Plex Mono, by IBM. SIL Open Font License 1.1.</li></ul>
    <p>Served by Google Fonts. Licence text: <a href="https://openfontlicense.org" rel="noopener">openfontlicense.org</a>.</p></section>
  <section><h2>Software</h2><ul>
    <li>@vercel/blob: Apache License 2.0.</li>
    <li>@payos/node: ISC License.</li>
    <li>Capacitor (@capacitor/core, @capacitor/ios, @capacitor/local-notifications): MIT License.</li></ul></section>
  <section><h2>Icons and images</h2><p>The app icon and interface icons were drawn for Ashclock.</p></section>
  <section><h2>Research</h2><p>Lifespan factors cite the published studies listed next to each line of your estimate. Findings are summarised in our own words.</p></section>
</main>
''', 'M.boot();')
