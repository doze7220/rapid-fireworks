const PARAMS = {
  maxLevel: 1000,                  // 各パラメータの最大レベル (初期: 1000)
  craftBaseTime: 10,               // 製作の基本時間（秒） (初期: 10)
  craftTimePerUpgrade: 2,          // 製作時間アップグレードごとの増加量 (初期: 2)
  autoClickBaseInterval: 150,      // 自動製作の初期間隔（ミリ秒） (初期: 260)
  autoClickIntervalDecrease: 14,   // 自動製作レベルごとの間隔短縮量 (初期: 14)
  autoClickMinInterval: 48,        // 自動製作の最小間隔（ミリ秒） (初期: 48)
  autoClickMaxLevel: 10,           // 自動製作の最大レベル (初期: 10)
  showEndMinWait: 2500,            // ショー終了後の最低待機時間（ミリ秒） (初期: 2500)
  finishParticleThreshold: 12,     // ショー終了判定となる残りパーティクル数 (初期: 12)
  showPrepEffect: 0,               // クラフト終了後のレベルアップ演出 (1: 表示, 0: スキップ)
  curtainDuration: 3000,           // 暗幕の演出時間（ミリ秒） (初期: 3000)
  rankThresholds: { S: 900, A: 650, B: 400, C: 220, D: 90 }, // 評価ランクの閾値
  resultWeights: { color: 0.18, spread: 0.18, amount: 0.18, firework: 0.28, audience: 0.18 }, // 各項目の重み
  balanceBonusRate: 0.45,          // 各レベルが均衡している時のボーナス倍率 (初期: 0.45)
  audienceRandomRange: 181,        // 観客反応のランダム幅 (初期: 181)
  audienceRandomOffset: -60,       // 観客反応のオフセット (初期: -60)
  upgradeCosts: { click: 18, autoClick: 35, time: 22 }, // 各アップグレードの必要ポイント
  nightSky: { starCount: 260, milkyWayDotCount: 520 }, // 星と天の川の描画数
  fireworks: {
    maxMainCount: 35,              // ショー本編での最大発射数 (初期: 35)
    maxResultLoopCount: 6,         // リザルト画面での最大発射数 (初期: 6)
    maxTurns: 5,                   // ショー本編の最大ターン数 (初期: 5)
    particleCap: 720,              // 1発あたりの最大パーティクル数 (初期: 720)
    finaleExtraParticles: 250,     // フィナーレ用の追加パーティクル数 (初期: 250)
    baseParticles: 34,             // 基本パーティクル数 (初期: 34)
    spreadParticleFactor: 1.75,    // 拡散レベルによるパーティクル増加係数 (初期: 1.75)
    skyFlashNormal: 0.18,          // 通常時の空の発光強度 (初期: 0.18)
    skyFlashFinale: 0.34,          // フィナーレ時の空の発光強度 (初期: 0.34)
    gravityBase: 0.045,            // 基本重力 (初期: 0.038 -> 0.045に変更)
    gravityRandom: 0.012,          // 重力のバラツキ (初期: 0.012)
    wind: 0.002,                   // 風の強さ (初期: 0.002)
    wobbleFactor: 0.08,            // 形状の揺らぎ (初期: 0.08)
    turnWaitRatio: 0.25,           // 次のターンの待ち時間係数 (初期: 0.75 -> 0.25に変更)
    ringLayerWeights: [1.0, 0.50, 0.25], // 多重リングの各層のパーティクル数比率 (外側から順)
    unlockLevels: {                // 解禁レベル (初期値)
      ring: 50,
      clusterRing: 110,
      willow: 120,
      cluster: 200,
      ring2: 250,
      clusterRing2: 300,
      willowLine: 320,
      strobe: 400,
      clusterStrobe: 450,
      ring3: 550,
      clusterRing3: 600,
      heart: 720,
      clusterHeart: 800
    },
    willowTrail: {                 // 柳等の軌跡演出
      initialSizeFactor: 0.5,      // 軌跡の初期サイズ (初期: 0.33 -> 0.5に変更)
      spawnInterval: 6,            // 発生フレーム間隔 (初期: 6)
      maxHistory: 12               // 保持数/長さ (初期: 12)
    },
    cluster: {                     // クラスター（親子）花火
      childScale: 0.5,             // 子花火のサイズ倍率 (初期: 0.25 -> 0.5に変更)
      parentSpeedBase: 0.2,        // 親火花の基本初速 (初期: 0.5 -> 0.2に変更)
      parentSpeedRandom: 0.5,      // 親火花の初速の幅 (初期: 0.5)
      count: 4,                    // 親火花の基本数 (初期: 4)
      weightCluster: 1,            // クラスター系の出現重み (初期: 1)
      weightNonCluster: 5,         // 通常系花火の出現重み (初期: 5)
      childScaleRandom: 0.5        // 子花火のサイズのランダムなバラツキ (初期: 0.2)
    }
  }
};

// ==========================================
// スマートフォン（モバイル環境）用パラメータチューニング
// ==========================================
(function () {
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  if (isMobile) {
    // 星空の描画数を削減して描画負荷を下げる
    PARAMS.nightSky.starCount = 120;
    PARAMS.nightSky.milkyWayDotCount = 200;

    // 花火の同時発射数と最大パーティクル数を制限
    PARAMS.fireworks.maxMainCount = 24;          // PC: 35 -> モバイル: 24
    PARAMS.fireworks.particleCap = 360;          // PC: 720 -> モバイル: 360
    PARAMS.fireworks.finaleExtraParticles = 120; // PC: 250 -> モバイル: 120
    PARAMS.fireworks.baseParticles = 24;         // PC: 34 -> モバイル: 24
    PARAMS.fireworks.spreadParticleFactor = 1.0; // PC: 1.75 -> モバイル: 1.0

    // 柳の残像の長さも少し短くして負荷軽減
    PARAMS.fireworks.willowTrail.maxHistory = 8; // PC: 12 -> モバイル: 8
    PARAMS.fireworks.willowTrail.spawnInterval = 8; // PC: 6 -> モバイル: 8
  }
})();
