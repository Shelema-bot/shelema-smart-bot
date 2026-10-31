const mongoose = require('mongoose');

const liveMatchSnapshotSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    leagueKey: {
      type: String,
      required: true,
      index: true,
      enum: ['ethiopia', 'epl', 'ucl', 'all'],
    },
    leagueName: {
      type: String,
      default: '',
    },
    leagueFlag: {
      type: String,
      default: '⚽',
    },
    homeTeam: {
      type: String,
      required: true,
      trim: true,
    },
    awayTeam: {
      type: String,
      required: true,
      trim: true,
    },
    homeScore: {
      type: Number,
      default: 0,
    },
    awayScore: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      default: 'NS',
    },
    minute: {
      type: String,
      default: '',
    },
    events: {
      type: [String],
      default: [],
    },
    sentAlerts: {
      type: [String],
      default: [],
    },
    lastPolledAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      index: { expireAfterSeconds: 0 },
    },
  },
  {
    timestamps: true,
  }
);

// Index for active match lookups
liveMatchSnapshotSchema.index({ leagueKey: 1, status: 1 });

const LiveMatchSnapshot = mongoose.model('LiveMatchSnapshot', liveMatchSnapshotSchema);

module.exports = LiveMatchSnapshot;
