const User = require('../models/userModel');

function toDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getYesterdayKey(date = new Date()) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
    return toDateKey(d);
}

function buildLast7Days(historySet, now = new Date()) {
    const days = [];
    const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let offset = 6; offset >= 0; offset--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
        const key = toDateKey(d);
        days.push({
            date: key,
            label: offset === 0 ? 'Today' : labels[d.getDay()],
            active: historySet.has(key)
        });
    }
    return days;
}

function getStreakSummary(user, now = new Date()) {
    const today = toDateKey(now);
    const yesterday = getYesterdayKey(now);
    const history = Array.isArray(user?.studyHistory) ? user.studyHistory : [];
    const historySet = new Set(history);
    const lastStudyDate = user?.lastStudyDate || '';
    const studiedToday = lastStudyDate === today || historySet.has(today);

    // If user missed yesterday AND hasn't studied today, active streak is 0 (broken)
    const isAlive = lastStudyDate === today || lastStudyDate === yesterday;
    const currentStreak = isAlive ? (user?.currentStreak || 0) : 0;
    const longestStreak = Math.max(user?.longestStreak || 0, currentStreak);

    return {
        currentStreak,
        longestStreak,
        lastStudyDate,
        studiedToday,
        totalActiveDays: historySet.size,
        last7Days: buildLast7Days(historySet, now)
    };
}

async function recordStudyActivity(userId, now = new Date()) {
    const user = await User.findById(userId);
    if (!user) return null;

    const today = toDateKey(now);
    const yesterday = getYesterdayKey(now);
    const history = Array.isArray(user.studyHistory) ? [...user.studyHistory] : [];

    if (!history.includes(today)) {
        history.push(today);
    }

    // Keep last 90 unique dates sorted
    const uniqueSorted = Array.from(new Set(history)).sort().slice(-90);

    let nextCurrent = user.currentStreak || 0;
    if (user.lastStudyDate === today) {
        nextCurrent = Math.max(1, nextCurrent);
    } else if (user.lastStudyDate === yesterday) {
        nextCurrent = nextCurrent + 1;
    } else {
        nextCurrent = 1;
    }

    const nextLongest = Math.max(user.longestStreak || 0, nextCurrent);

    user.currentStreak = nextCurrent;
    user.longestStreak = nextLongest;
    user.lastStudyDate = today;
    user.studyHistory = uniqueSorted;
    await user.save();

    return getStreakSummary(user, now);
}

module.exports = {
    toDateKey,
    getStreakSummary,
    recordStudyActivity
};
