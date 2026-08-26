(function () {
  const expandedAiImageDomains = Array.isArray(window.hideTheAiImageBlocklist)
    ? window.hideTheAiImageBlocklist
    : [];

  const filterCategories = {
    aiToolsAndCompanies: {
      label: "AI tools and companies",
      description: "General AI products, model companies, and AI tool directories.",
      enabledByDefault: true,
      domains: [
        "ai.google",
        "anthropic.com",
        "character.ai",
        "chatgpt.com",
        "claude.ai",
        "elevenlabs.io",
        "futurepedia.io",
        "huggingface.co",
        "perplexity.ai",
        "poe.com",
        "replicate.com",
        "runwayml.com",
        "synthesia.io",
        "theresanaiforthat.com",
        "toolify.ai",
        "writesonic.com"
      ],
      textPatterns: []
    },
    aiSlopSites: {
      label: "AI slop generators",
      description: "Sites centered on generated images, music, video, or low-effort AI media.",
      enabledByDefault: true,
      domains: [
        "higgsfield.ai",
        "klingai.com",
        "luma.ai",
        "pika.art",
        "suno.com",
        "udio.com"
      ],
      textPatterns: [
        "\\bAI\\s+(generated|image|images|music|song|songs|video|videos)\\b",
        "\\bgenerate\\s+(images|music|songs|videos)\\s+with\\s+AI\\b"
      ]
    },
    expandedAiImageBlocklist: {
      label: "Expanded AI image blocklist",
      description:
        `${expandedAiImageDomains.length.toLocaleString()} whole sites associated with ` +
        "AI-generated imagery.",
      enabledByDefault: true,
      domains: expandedAiImageDomains,
      textPatterns: []
    },
    aiGeneratedArticles: {
      label: "AI-generated articles",
      description: "Curated sites that publish AI-generated articles or operate as AI content mills.",
      enabledByDefault: true,
      domains: [
        "celebritiesdeaths.com",
        "dailytimeupdate.com",
        "getintoknowledge.com",
        "globalvillagespace.com",
        "ibusinessday.com",
        "irelandtopnews.com",
        "scoopearth.com"
      ],
      textPatterns: []
    },
    humanArtistReplacement: {
      label: "Artist replacement tools",
      description: "Companies and tools that replace human artists, writers, producers and creatives.",
      enabledByDefault: true,
      domains: [
        "ariamastering.com",
        "copy.ai",
        "jasper.ai",
        "landr.com",
        "midjourney.com"
      ],
      textPatterns: []
    },
    openAiArticles: {
      label: "OpenAI pages",
      description: "OpenAI blogs, announcements, product pages, and articles.",
      enabledByDefault: true,
      domains: [
        "openai.com"
      ],
      pathPatterns: [
        "^/(blog|news|research|stories|index|chatgpt|sora)(/|$)"
      ],
      textPatterns: []
    },
    stockAiMedia: {
      label: "In Google results: stock-site AI media",
      description: "Google result cards that point to AI media on stock, asset, or art sites.",
      enabledByDefault: true,
      domains: [],
      hostRules: [
        {
          domain: "pixabay.com",
          pathPatterns: [
            "/music/search/",
            "/images/search/",
            "/videos/search/"
          ],
          urlPatterns: [
            "content_type=ai"
          ],
          textPatterns: [
            "\\bAI generated\\b",
            "\\bAI-generated\\b",
            "\\bAI music\\b",
            "\\bAI image(s)?\\b",
            "\\bAI video(s)?\\b"
          ]
        },
        {
          domain: "freemusicarchive.org",
          textPatterns: [
            "\\bAI generated\\?\\s*Yes\\b",
            "\\bAI-generated\\b"
          ]
        },
        {
          domain: "artstation.com",
          textPatterns: [
            "\\bCreatedWithAI\\b",
            "\\bCreated\\s+With\\s+AI\\b",
            "\\bCreated\\s+with\\s+AI\\b",
            "\\bHide\\s+Projects\\s+Created\\s+With\\s+AI\\b"
          ]
        },
        {
          domain: "deviantart.com",
          textPatterns: [
            "\\bCreated\\s+using\\s+AI\\s+tools\\b",
            "\\bSuppress\\s+AI\\b",
            "\\bAI\\s+Content\\b"
          ]
        },
        {
          domain: "stock.adobe.com",
          urlPatterns: [
            "filters%5Bgentech%5D=true",
            "filters[gentech]=true"
          ],
          textPatterns: [
            "\\bGenerative\\s+AI\\b",
            "\\bAI-generated\\b",
            "\\bExclude\\s+Generative\\s+AI\\b"
          ]
        },
        {
          domain: "freepik.com",
          textPatterns: [
            "\\bAI-generated\\b",
            "\\bAI\\s+generated\\b",
            "\\bExclude\\s+AI-generated\\b"
          ]
        },
        {
          domain: "motionelements.com",
          textPatterns: [
            "\\bAI-generated\\b",
            "\\bExclude\\s+AI-generated\\b",
            "\\bContributor-captured\\b"
          ]
        },
        {
          domain: "behance.net",
          textPatterns: [
            "\\bAI-generated\\b",
            "\\bAI\\s+art\\b",
            "\\bCreated\\s+with\\s+AI\\b"
          ]
        },
        {
          domain: "dribbble.com",
          textPatterns: [
            "\\bAI-generated\\b",
            "\\bAI\\s+art\\b",
            "\\bCreated\\s+with\\s+AI\\b"
          ]
        },
        {
          domain: "newgrounds.com",
          textPatterns: [
            "\\bAI-generated\\b",
            "\\bAI\\s+art\\b",
            "\\bCreated\\s+with\\s+AI\\b"
          ]
        }
      ],
      textPatterns: []
    }
  };

  const enabledCategories = Object.fromEntries(
    Object.entries(filterCategories).map(([key, category]) => [
      key,
      Boolean(category.enabledByDefault)
    ])
  );

  const legacyBlockedSites = [
    ...new Set(
      Object.entries(filterCategories)
        .filter(([key]) => key !== "expandedAiImageBlocklist")
        .map(([, category]) => category)
        .flatMap((category) => category.domains || [])
        .sort()
    )
  ];
  const legacyBlockedSiteSets = [
    legacyBlockedSites,
    legacyBlockedSites.filter(
      (domain) => !(filterCategories.aiGeneratedArticles.domains || []).includes(domain)
    )
  ];

  window.googleSearchFilterDefaults = {
    searchMode: "normal-minus-ai",
    blockListedSites: true,
    filterAssetsOnSites: true,
    enabledCategories,
    filterCategories,
    blockedSites: [],
    legacyBlockedSites,
    legacyBlockedSiteSets,
    blocklistMigrationVersion: 1
  };
})();
