import type { SampleNewsItem } from '../types';

export const SAMPLE_NEWS_ITEMS: SampleNewsItem[] = [
  {
    id: 'sample-real-nasa',
    label: 'Science & Space Report',
    category: 'Scientific Record',
    headline: 'Webb Telescope Confirms Atmospheric Carbon Dioxide on Exoplanet WASP-39b',
    text: 'Scientists working with NASA’s James Webb Space Telescope reported clear evidence of carbon dioxide in the atmosphere of WASP-39b, a gas giant exoplanet orbiting a Sun-like star roughly 700 light-years away. Using the observatory’s Near-Infrared Spectrograph, researchers detected a distinct absorption signature between 4.1 and 4.6 microns, marking the first undisputed detection of carbon dioxide on a planet outside the solar system. The peer-reviewed findings were published in Nature by an international consortium of astronomers.',
    demoReport: {
      verdict: 'LIKELY_REAL',
      confidenceScore: 93,
      summary:
        'Core details match peer-reviewed astronomical findings published in Nature regarding JWST spectroscopy of WASP-39b.',
      detailedExplanation:
        'The text accurately describes the landmark 2022–2023 James Webb Space Telescope observation of WASP-39b using NIRSpec. The distance (~700 light-years), the spectral band around 4.1–4.6 microns, and publication in Nature align with documented NASA and Space Telescope Science Institute press releases.',
      factVsPredictionNote:
        'Sample Reference Report: Corroborated against public NASA mission archives and Nature publication records rather than linguistic guesswork.',
      claims: [
        {
          statement: 'JWST detected carbon dioxide in the atmosphere of exoplanet WASP-39b.',
          status: 'SUPPORTED',
          rationale: 'Confirmed by NASA mission releases and peer-reviewed NIRSpec transmission spectroscopy.',
        },
        {
          statement: 'WASP-39b is a gas giant orbiting a star roughly 700 light-years away.',
          status: 'SUPPORTED',
          rationale: 'Consistent with NASA Exoplanet Archive orbital and distance parameters.',
        },
        {
          statement: 'Findings were published in the journal Nature.',
          status: 'SUPPORTED',
          rationale: 'Published by the JWST Transiting Exoplanet Community Early Release Science Team in Nature.',
        },
      ],
      suspiciousPhrases: [],
      sources: [
        {
          title: 'NASA’s Webb Detects Carbon Dioxide in Exoplanet Atmosphere',
          url: 'https://www.nasa.gov/universe/nasas-webb-detects-carbon-dioxide-in-exoplanet-atmosphere/',
          domain: 'nasa.gov',
        },
        {
          title: 'Identification of carbon dioxide in an exoplanet atmosphere — Nature',
          url: 'https://www.nature.com/articles/s41586-022-05269-w',
          domain: 'nature.com',
        },
      ],
      recommendation:
        'Even when scientific news aligns with credible press releases, review the linked primary journal paper or agency release to confirm exact dates and context.',
      isDemoSample: true,
    },
  },
  {
    id: 'sample-fake-viral',
    label: 'Sensational Viral Hoax',
    category: 'Social Media Post',
    headline: 'URGENT: New Global Smartphone Tax Takes Effect Monday Without Public Vote',
    text: 'EXPOSED!! Share this before it gets DELETED!! A secret international panel just signed a binding law forcing every smartphone owner to pay a mandatory $150 annual Wi-Fi radiation tax starting this Monday! Mainstream media is completely hiding this 100% confirmed decree, and anyone who doesn’t opt out by midnight via an undisclosed government portal will have their mobile data permanently throttled!!',
    demoReport: {
      verdict: 'LIKELY_FAKE',
      confidenceScore: 91,
      summary:
        'Exhibit classic viral hoax markers: fabricated secret decrees, impossible enforcement timelines, urgent sharing pressure, and zero official legislative record.',
      detailedExplanation:
        'No international body possesses legal authority to impose a binding global tax directly on individual smartphone owners without national legislation. The text relies on fear-inducing urgency ("before it gets DELETED", "opt out by midnight"), anonymous attribution ("secret international panel"), and conspiratorial framing ("Mainstream media is completely hiding this") rather than verifiable bill numbers, agencies, or jurisdictions.',
      factVsPredictionNote:
        'Sample Reference Report: Both institutional legal constraints and linguistic manipulation indicators strongly contradict the claim.',
      claims: [
        {
          statement: 'A secret international panel enacted a binding $150 annual smartphone Wi-Fi radiation tax.',
          status: 'CONTRADICTED',
          rationale: 'No international body can levy direct personal telecom taxes without domestic legislative ratification; no such law exists.',
        },
        {
          statement: 'Failure to opt out by midnight results in permanent mobile data throttling.',
          status: 'CONTRADICTED',
          rationale: 'Common phishing/hoax scare tactic designed to trigger panic sharing or lure users to fraudulent portals.',
        },
      ],
      suspiciousPhrases: [
        {
          phrase: 'Share this before it gets DELETED!!',
          reason: 'Urgency-driven engagement bait frequently used to bypass critical scrutiny in misinformation posts.',
          severity: 'HIGH',
        },
        {
          phrase: 'secret international panel',
          reason: 'Vague, unverifiable authority figure with no named institution, treaty, or legislative citation.',
          severity: 'HIGH',
        },
        {
          phrase: 'Mainstream media is completely hiding this 100% confirmed decree',
          reason: 'Conspiratorial framing paired with absolute certainty ("100% confirmed") and zero primary evidence.',
          severity: 'MEDIUM',
        },
      ],
      sources: [
        {
          title: 'FTC Consumer Advice: How to Recognize Misinformation and Viral Scams',
          url: 'https://consumer.ftc.gov/scams',
          domain: 'consumer.ftc.gov',
        },
      ],
      recommendation:
        'Do not share urgent claims about sudden fees or deadlines without verifying them directly on official government (.gov) or telecom regulator websites.',
      isDemoSample: true,
    },
  },
  {
    id: 'sample-unverified-breaking',
    label: 'Unverified Breaking Rumor',
    category: 'Unconfirmed Claim',
    headline: 'Regional Power Utility Reportedly Testing AI Grid Rerouting Ahead of Winter',
    text: 'According to an unconfirmed post circulating on local community forums Tuesday evening, a mid-sized regional electricity provider in the Pacific Northwest has quietly begun testing an autonomous grid-balancing software update across three rural substations. The post claims residents noticed brief 10-second voltage dips late at night, though no official utility advisory or regulatory filing has been issued yet.',
    demoReport: {
      verdict: 'UNVERIFIED',
      confidenceScore: 54,
      summary:
        'Derived from an anonymous forum post without corroborating utility notices, regulatory filings, or independent local reporting.',
      detailedExplanation:
        'While utilities routinely test grid automation and brief voltage fluctuations can happen during maintenance, the specific claim linking localized voltage dips to an autonomous AI software trial rests solely on an unconfirmed forum post. Without a named utility, substation identifier, or official statement, there is insufficient reliable evidence to confirm or refute the story.',
      factVsPredictionNote:
        'Sample Reference Report: Neither corroborated nor disproven — held as UNVERIFIED because primary documentation is absent.',
      claims: [
        {
          statement: 'A Pacific Northwest utility is testing autonomous grid-balancing software across three rural substations.',
          status: 'UNVERIFIED',
          rationale: 'No named utility, press release, or public regulatory docket confirms this trial.',
        },
        {
          statement: 'Residents experienced brief 10-second voltage dips late at night.',
          status: 'UNVERIFIED',
          rationale: 'Anecdotal forum reports without outage logs or utility confirmation cannot be independently verified.',
        },
      ],
      suspiciousPhrases: [
        {
          phrase: 'unconfirmed post circulating on local community forums',
          reason: 'Single anonymous social source without primary documentation or corroboration.',
          severity: 'MEDIUM',
        },
        {
          phrase: 'no official utility advisory or regulatory filing has been issued yet',
          reason: 'Explicit absence of verifiable institutional records.',
          severity: 'MEDIUM',
        },
      ],
      sources: [],
      recommendation:
        'Wait for an official statement from the local power provider or verified local news coverage before treating forum rumors as established fact.',
      isDemoSample: true,
    },
  },
];
