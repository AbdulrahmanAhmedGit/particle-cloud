export type Locale = 'en' | 'ar';

export interface TranslationCatalog {
  meta: {
    title: string;
    description: string;
    ogTitle: string;
    ogDescription: string;
  };
  nav: {
    brand: string;
    exhibition: string;
    mechanism: string;
    playground: string;
    evidence: string;
    video: string;
    licensing: string;
    switchLabel: string;
    switchAriaLabel: string;
    darkMode: string;
    mobileMenuTitle: string;
    menuOpen: string;
    menuClose: string;
  };
  overview: {
    title: string;
    description: string;
    follow: string;
    steps: { title: string; description: string }[];
  };
  chapters: {
    signal: string;
    recovery: string;
    records: string;
  };
  detail: {
    method: string;
    packets: string;
    diagnostics: string;
    repair: string;
    conditions: string;
  };
  arrival: {
    headlineLine1: string;
    headlineLine2: string;
    lead: string;
    exploreCta: string;
    playgroundCta: string;
    specimenCaption: string;
    specimenWordLabel: string;
    revealToggleShow: string;
    revealToggleHide: string;
    replayFormation: string;
  };
  secret: {
    title: string;
    body1: string;
    lensInstruction: string;
  };
  anatomy: {
    title: string;
    subtitle: string;
    modes: {
      artwork: string;
      structure: string;
      pilots: string;
      sampling: string;
      encoded: string;
    };
    modeDescriptions: {
      artwork: string;
      structure: string;
      pilots: string;
      sampling: string;
      encoded: string;
    };
    freeze: string;
    resume: string;
    inspectPrompt: string;
    inspector: {
      index: string;
      role: string;
      pilotRole: string;
      dataRole: string;
      coordinates: string;
      offset: string;
      polarity: string;
      bitValue: string;
    };
  };
  contrast: {
    title: string;
    subtitle: string;
    wordInputLabel: string;
    bitFlipPrompt: string;
    injectNoiseLabel: string;
    flipsCountLabel: string;
    clearFlips: string;
    dipoleTitle: string;
    dipoleBit1: string;
    dipoleBit0: string;
    formulaCaption: string;
    channelsTitle: string;
    channelNames: {
      luma: string;
      chroma: string;
      blue: string;
    };
    bchTitle: string;
    bchSummary: string;
    crcLabel: string;
    recoveredLabel: string;
    valid: string;
    invalid: string;
    unrecoverable: string;
  };
  temporal: {
    title: string;
    subtitle: string;
    messageLabel: string;
    repairToggle: string;
    play: string;
    pause: string;
    stepBack: string;
    stepForward: string;
    frameLabel: string;
    blendLabel: string;
    loopLabel: string;
    syncMarkerNote: string;
    dataWordNote: string;
    parityWordNote: string;
    numericContrastNote: string;
  };
  channel: {
    title: string;
    subtitle: string;
    controls: {
      blur: string;
      noise: string;
      contrast: string;
      tint: string;
      reset: string;
      runScan: string;
    };
    status: {
      decoded: string;
      alignedOnly: string;
      failed: string;
    };
    readout: {
      decodedWord: string;
      pilotScore: string;
      channelUsed: string;
      thresholdNote: string;
    };
    boundaryNotice: string;
  };
  xor: {
    title: string;
    subtitle: string;
    resetGroup: string;
    dropOnePreset: string;
    dropTwoPreset: string;
    dropParityPreset: string;
    paritySlotLabel: string;
    missingLabel: string;
    presentLabel: string;
    status: {
      complete: string;
      recoverable: string;
      unrecoverable_multiple: string;
      unrecoverable_no_parity: string;
    };
    explanation: {
      complete: string;
      recoverable: string;
      unrecoverable_multiple: string;
      unrecoverable_no_parity: string;
    };
    lengthNote: string;
  };
  playground: {
    title: string;
    subtitle: string;
    modeLabels: {
      text: string;
      hex: string;
      binary: string;
      decimal: string;
      octal: string;
    };
    payloadLabel: string;
    byteCounter: string;
    byteLimitExceeded: string;
    emptyPayloadError: string;
    invalidNumericError: string;
    styleLabels: {
      auto: string;
      classic: string;
      shell: string;
    };
    presetsLabel: string;
    presets: {
      cobalt: string;
      amethyst: string;
      emerald: string;
      rose: string;
      arabic: string;
    };
    controls: {
      style: string;
      tint: string;
      background: string;
      contrast: string;
      particles: string;
      dust: string;
      rotation: string;
      fold: string;
      motion: string;
      seed: string;
      frameMs: string;
      packetMs: string;
      blendMs: string;
      repair: string;
      embedText: string;
      advancedToggle: string;
      reset: string;
      exportGif: string;
      exporting: string;
      verifyPixels: string;
      verifying: string;
      uploadGif: string;
    };
    decoderPanel: {
      title: string;
      pixelSuccessText: string;
      pixelSuccessNumeric: string;
      pixelFailure: string;
      commentNotice: string;
      framesDecoded: string;
      privacyNote: string;
    };
    pythonPanel: {
      title: string;
      copy: string;
      copied: string;
      licenseReminder: string;
    };
  };
  evidence: {
    title: string;
    subtitle: string;
    colorChart: {
      title: string;
      subtitle: string;
      pipelineLabels: {
        color_read: string;
        color_retry: string;
        color_128: string;
      };
      hueLabels: {
        blue: string;
        purple: string;
        green: string;
        pink: string;
      };
      widthLabel: string;
      correctAxis: string;
      sixHueCallout: string;
    };
    lossChart: {
      title: string;
      subtitle: string;
      lengthLabel: string;
      bytesUnit: string;
      metricModeLabels: {
        completion10s: string;
        medianLatency: string;
        p95Latency: string;
      };
      repeatOnly: string;
      repeatPlusXor: string;
      conditionLabels: {
        none: string;
        indep5: string;
        indep15: string;
        burst15: string;
      };
    };
    limitationsTitle: string;
    limitationsList: string[];
    reproduceTitle: string;
    downloadsTitle: string;
    downloadPaper: string;
    downloadGif: string;
    downloadCsvs: string;
  };
  video: { title: string; play: string; watchOnYouTube: string };
  licensing: {
    title: string;
    subtitle: string;
    draftBannerTitle: string;
    draftBannerBody: string;
    tabs: {
      overview: string;
      licenseText: string;
      commercial: string;
      notices: string;
    };
    categories: Record<
      'personal' | 'educational' | 'nonprofit' | 'commercial' | 'saas' | 'ai',
      {
        name: string;
        summary: string;
        conditions: string;
      }
    >;
    overlapRule: string;
    separateWorksBody: string;
    licenseDocNote: string;
    commercialStepsTitle: string;
    commercialSteps: string[];
    commercialDisclaimer: string;
    noticesIntro: string;
    thirdPartyTitle: string;
    thirdPartyGifenc: string;
    thirdPartyExternal: string;
  };
  closing: {
    headline: string;
    body: string;
    links: {
      paper: string;
      repo: string;
      playground: string;
      licensing: string;
    };
    footerNote: string;
  };
}
