// 10 structured scam guides for the Safety Center

export const SAFETY_GUIDES = [
  {
    id: 'upi',
    title: '1. UPI Payment Scams',
    icon: 'wallet-outline',
    colorKey: 'danger',
    whatIsIt:
      'Frauds where attackers trick users into sending money via UPI collect requests, fake QR codes, or bogus refund links.',
    howItWorks:
      'A scammer pretends to buy an item or send a refund/prize, then sends a UPI collect request or QR code claiming you must enter your UPI PIN to "receive" money.',
    warningSigns: [
      'Being asked to enter your UPI PIN or scan a QR code to receive money.',
      'Urgent "approve payment request" pop-ups inside UPI apps.',
      'Promises of instant cashback or refunds from strangers.',
    ],
    howToStaySafe: [
      'Remember: UPI PIN is ONLY needed when money leaves your account—never to receive funds.',
      'Decline unknown collect requests immediately.',
      'Verify the payee name and amount carefully before entering your PIN.',
    ],
    ifVictim: [
      'Call National Cybercrime Helpline 1930 immediately (Golden Hour) and report at cybercrime.gov.in.',
      'Contact your bank and UPI app support with the UTR / transaction ID.',
      'Change your UPI PIN and block the sender.',
    ],
  },
  {
    id: 'otp',
    title: '2. OTP Scams',
    icon: 'key-outline',
    colorKey: 'danger',
    whatIsIt:
      'Social engineering attacks aimed at stealing the 4–6 digit One-Time Password sent to your phone.',
    howItWorks:
      'Caller or SMS sender poses as a bank official, courier agent, or acquaintance who "accidentally" triggered an OTP to your phone and asks you to read it back.',
    warningSigns: [
      'Anyone asking you to share, forward, or read out an OTP.',
      'Claims of an "accidental transfer" or "SIM upgrade verification".',
      'Panic or time pressure ("tell me the code before it expires").',
    ],
    howToStaySafe: [
      'Never share any OTP with anyone—even people claiming to be from your bank or police.',
      'Read the full SMS text carefully; it states what the OTP authorizes.',
      'Enable SIM lock / PIN on your mobile number.',
    ],
    ifVictim: [
      'Call your bank immediately to block cards, netbanking, or unauthorized logins.',
      'Report financial loss on 1930 and cybercrime.gov.in.',
      'Change your account passwords and review recent logins.',
    ],
  },
  {
    id: 'bank',
    title: '3. Fake Bank Messages',
    icon: 'business-outline',
    colorKey: 'danger',
    whatIsIt:
      'Fraudulent SMS or WhatsApp alerts claiming your bank account, debit card, or KYC will be blocked.',
    howItWorks:
      'Messages use urgent threats ("Account blocked in 2 hours") and include a link to a fake bank login page that harvests your customer ID, password, and OTP.',
    warningSigns: [
      'Sent from a personal 10-digit mobile number instead of an official bank sender ID.',
      'Links pointing to misspelled domains (e.g., sbi-kyc-update.xyz).',
      'Threats of immediate account freeze or PAN/KYC penalty.',
    ],
    howToStaySafe: [
      'Never tap KYC or unblock links inside SMS/WhatsApp.',
      'Check account status directly inside your official bank mobile app.',
      'Report suspicious messages (with no money lost) on Sanchar Saathi Chakshu.',
    ],
    ifVictim: [
      'Freeze your bank account / netbanking via your official bank helpline immediately.',
      'Dial 1930 and submit a complaint on cybercrime.gov.in with screenshots.',
      'Reset your banking password and PINs from a safe device.',
    ],
  },
  {
    id: 'lottery',
    title: '4. Lottery & Prize Scams',
    icon: 'gift-outline',
    colorKey: 'warning',
    whatIsIt:
      'Fake announcements claiming you won cash, an iPhone, a car, or a lucky draw you never entered.',
    howItWorks:
      'Victims are asked to pay an "advance processing fee", "GST/tax", or "courier charge" before the supposed prize can be released.',
    warningSigns: [
      'Winning a lottery or contest you never participated in.',
      'Requests to pay small fees upfront to unlock a large prize.',
      'Unrealistic rewards paired with "claim today only" urgency.',
    ],
    howToStaySafe: [
      'Genuine prizes never require winners to pay processing or release fees.',
      'Do not share Aadhaar, PAN, or bank details to claim unknown rewards.',
      'Ignore and block the sender.',
    ],
    ifVictim: [
      'Stop sending further "fee" payments immediately—scammers keep asking for more.',
      'Report any money lost on 1930 and cybercrime.gov.in.',
      'Report the fraud number/message on Sanchar Saathi Chakshu.',
    ],
  },
  {
    id: 'phishing',
    title: '5. Phishing Links',
    icon: 'link-outline',
    colorKey: 'warning',
    whatIsIt:
      'Deceptive web links crafted to look like trusted banks, shopping sites, government portals, or delivery trackers.',
    howItWorks:
      'Clicking the link opens a clone login or payment page (often using HTTPS too) that captures whatever credentials or card details you type.',
    warningSigns: [
      'Shortened links hiding the real domain (e.g., bit.ly) from unknown senders.',
      'Extra words, hyphens, or swapped numbers/letters (paypa1, amaz0n-gift).',
      'Unusual domain extensions (.xyz, .top, .click) impersonating big brands.',
    ],
    howToStaySafe: [
      'Inspect the full domain name before entering any login or payment info.',
      'Remember: HTTPS only encrypts transit—phishing sites also use HTTPS.',
      'Bookmark official banking and government websites instead of using message links.',
    ],
    ifVictim: [
      'Change the password of the compromised account immediately.',
      'If card or bank info was entered, call your bank to block the card and dial 1930.',
      'Run a security scan if anything was downloaded.',
    ],
  },
  {
    id: 'job',
    title: '6. Job & Task Scams',
    icon: 'briefcase-outline',
    colorKey: 'warning',
    whatIsIt:
      'Fake work-from-home offers promising high daily pay for liking videos, rating hotels, or data entry.',
    howItWorks:
      'Scammers pay a tiny reward for the first 1–2 simple tasks to build trust, then demand "prepaid task deposits" or "VIP upgrade fees" that you never get back.',
    warningSigns: [
      'High salary promises (e.g., Rs 3,000–8,000/day) for zero-skill part-time tasks.',
      'Recruitment conducted purely via Telegram/WhatsApp without official interviews.',
      'Asking you to deposit money to unlock higher-paying tasks or withdrawals.',
    ],
    howToStaySafe: [
      'Real employers never ask job applicants to pay security deposits or task fees.',
      'Verify company careers pages on official domains before applying.',
      'Never share bank account access or become a "money mule" for others.',
    ],
    ifVictim: [
      'Stop depositing any additional "unlock" money immediately.',
      'Save Telegram/WhatsApp chats, UPI IDs, and bank receipts, then dial 1930 and file on cybercrime.gov.in.',
    ],
  },
  {
    id: 'support',
    title: '7. Fake Customer Care Scams',
    icon: 'headset-outline',
    colorKey: 'danger',
    whatIsIt:
      'Fraudsters post fake helpline numbers on search engines or social media pretending to be bank, airline, or wallet support.',
    howItWorks:
      'When you call the fake number, they ask you to install screen-sharing apps (AnyDesk, TeamViewer) or submit a "refund form" containing your PIN/CVV.',
    warningSigns: [
      'Support numbers found in comments or unverified listings instead of the official app/website.',
      'Agent asking you to install remote-access or ".apk" apps.',
      'Asking for card CVV, PIN, or OTP to process a refund.',
    ],
    howToStaySafe: [
      'Get customer care numbers ONLY from inside the official app, bank card, or verified website.',
      'Never install remote screen-sharing apps while handling payments.',
    ],
    ifVictim: [
      'Uninstall any remote-access or unknown APK app immediately and turn off mobile data/Wi-Fi.',
      'Call your bank from another phone and dial 1930 + cybercrime.gov.in.',
    ],
  },
  {
    id: 'social',
    title: '8. Social Media Scams',
    icon: 'chatbubbles-outline',
    colorKey: 'primary',
    whatIsIt:
      'Hacked friend accounts, fake giveaway pages, or impersonation profiles on Instagram, WhatsApp, and Facebook.',
    howItWorks:
      'A compromised friend account messages you asking for urgent emergency money via UPI, or a fake brand account asks you to click a link for a giveaway.',
    warningSigns: [
      'A friend suddenly asking for urgent money on chat without calling.',
      'Giveaway messages asking for shipping fees or login verification.',
      'Requests to forward a 6-digit login/WhatsApp verification code.',
    ],
    howToStaySafe: [
      'Always verify emergency money requests by calling your friend on their real phone number.',
      'Enable Two-Factor Authentication (2FA) / Two-Step Verification on WhatsApp and social apps.',
    ],
    ifVictim: [
      'Warn your contacts if your account was hijacked so they do not send money.',
      'Re-secure your account with 2FA and report financial fraud on 1930 / cybercrime.gov.in.',
    ],
  },
  {
    id: 'investment',
    title: '9. Investment & Crypto Scams',
    icon: 'trending-up-outline',
    colorKey: 'warning',
    whatIsIt:
      'Fake trading apps, WhatsApp/Telegram stock tip groups, and schemes promising guaranteed doubled returns.',
    howItWorks:
      'Victims see fake profits on a rigged dashboard/app and deposit larger amounts, but withdrawals are blocked unless huge "taxes" or "service charges" are paid.',
    warningSigns: [
      'Guaranteed or risk-free high returns (e.g., "double your money in 7 days").',
      'Pressure to install unlisted trading ".apk" apps outside official stores.',
      'Being asked to transfer funds into random personal or mule bank accounts.',
    ],
    howToStaySafe: [
      'Verify investment platforms and advisors with SEBI-registered directories.',
      'Be skeptical of unsolicited Telegram/WhatsApp stock or crypto groups.',
    ],
    ifVictim: [
      'Do not pay "withdrawal taxes" to recover stuck funds.',
      'Preserve app screenshots, bank transfer proofs, and report immediately via 1930 and cybercrime.gov.in.',
    ],
  },
  {
    id: 'identity',
    title: '10. Identity Theft',
    icon: 'id-card-outline',
    colorKey: 'danger',
    whatIsIt:
      'Misuse of your Aadhaar, PAN, passport, photos, or SIM details to open fake accounts, loans, or commit fraud in your name.',
    howItWorks:
      'Scammers collect ID documents through fake job/rental/KYC forms or phishing links, then take unauthorized loans or issue SIM cards.',
    warningSigns: [
      'Unexpected loan alerts, credit score inquiries, or OTPs for services you never applied for.',
      'Sudden loss of mobile network signal (possible SIM swap attack).',
    ],
    howToStaySafe: [
      'Share Masked Aadhaar whenever full Aadhaar is not legally required.',
      'Never upload ID photos to unverified links or unknown WhatsApp contacts.',
      'Check active mobile connections linked to your ID on Sanchar Saathi (TAFCOP).',
    ],
    ifVictim: [
      'Contact your mobile operator immediately if your SIM stops working unexpectedly.',
      'Report unauthorized loans/accounts to the bank, credit bureau, and cybercrime.gov.in (or 1930 for financial loss).',
    ],
  },
];
