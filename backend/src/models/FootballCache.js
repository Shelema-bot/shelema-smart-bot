const mongoose = require('mongoose');

const footballCacheSchema = new mongoose.Schema(
  {
    cacheKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    league: {
      type: String,
      required: true,
      enum: ['ethiopia', 'epl', 'ucl', 'all'],
      index: true,
    },
    season: {
      type: Number,
      default: 2026,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: ['standings', 'matches', 'topscorers', 'league_info', 'live', 'details'],
      index: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    fetchedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for league and type lookups
footballCacheSchema.index({ league: 1, type: 1 });

const FootballCache = mongoose.model('FootballCache', footballCacheSchema);

module.exports = FootballCache;
