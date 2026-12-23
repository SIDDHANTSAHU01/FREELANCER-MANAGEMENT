import User from "../models/User.js";
import Project from "../models/Project.js";
import Proposal from "../models/Proposal.js";
import Invoice from "../models/Invoice.js";
import Task from "../models/Task.js";
import AuditLog from "../models/AuditLog.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getOnlineUserCount } from "../socket.js";

const buildLast6MonthsSeries = () => {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleString("en-US", { month: "short" }),
      year: d.getFullYear(),
      month: d.getMonth() + 1,
    });
  }
  return months;
};

export const getMyAnalytics = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const role = req.user.role;
  const months = buildLast6MonthsSeries();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const invoiceMatch =
    role === "client"
      ? { client: userId, createdAt: { $gte: sixMonthsAgo } }
      : role === "freelancer"
      ? { freelancer: userId, createdAt: { $gte: sixMonthsAgo } }
      : { createdAt: { $gte: sixMonthsAgo } };

  const monthlyInvoices = await Invoice.aggregate([
    { $match: { ...invoiceMatch, status: "paid" } },
    {
      $group: {
        _id: {
          year: { $year: "$paidAt" },
          month: { $month: "$paidAt" },
        },
        gross: { $sum: "$amount" },
        net: { $sum: "$netAmount" },
        fees: { $sum: "$platformFee" },
        count: { $sum: 1 },
      },
    },
  ]);

  const monthMap = new Map(
    monthlyInvoices.map((m) => [
      `${m._id.year}-${String(m._id.month).padStart(2, "0")}`,
      m,
    ])
  );

  const revenueTimeline = months.map((m) => {
    const data = monthMap.get(m.key);
    return {
      month: m.label,
      gross: data?.gross || 0,
      net: data?.net || 0,
      fees: data?.fees || 0,
      invoices: data?.count || 0,
    };
  });

  const projectFilter =
    role === "client" ? { client: userId } : role === "freelancer" ? { freelancer: userId } : {};

  const [projects, allMyInvoices, myProposals] = await Promise.all([
    Project.find(projectFilter).lean(),
    Invoice.find(role === "client" ? { client: userId } : role === "freelancer" ? { freelancer: userId } : {}).lean(),
    role === "freelancer" ? Proposal.find({ freelancer: userId }).lean() : Promise.resolve([]),
  ]);

  const projectIds = projects.map((p) => p._id);
  const taskStats = await Task.aggregate([
    { $match: { project: { $in: projectIds } } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  const paidInvoices = allMyInvoices.filter((i) => i.status === "paid");
  const pendingInvoices = allMyInvoices.filter((i) => i.status === "pending");

  const totalVolume = paidInvoices.reduce(
    (sum, i) => sum + (role === "freelancer" ? i.netAmount : i.amount),
    0
  );
  const pendingVolume = pendingInvoices.reduce((sum, i) => sum + i.amount, 0);

  const acceptedProposals = myProposals.filter((p) => p.status === "accepted").length;
  const winRate =
    myProposals.length > 0 ? Math.round((acceptedProposals / myProposals.length) * 100) : 0;

  const statusBreakdown = ["open", "in_progress", "in_review", "completed", "disputed"].map((s) => ({
    status: s,
    count: projects.filter((p) => p.status === s).length,
  }));

  res.json({
    role,
    onlineUsers: getOnlineUserCount(),
    kpis: {
      totalVolume,
      pendingVolume,
      activeProjects: projects.filter((p) => ["in_progress", "in_review"].includes(p.status)).length,
      completedProjects: projects.filter((p) => p.status === "completed").length,
      totalProjects: projects.length,
      winRate,
      proposalsSubmitted: myProposals.length,
      ratingAverage: req.user.ratingAverage || 0,
    },
    revenueTimeline,
    statusBreakdown,
    taskVelocity: ["todo", "in_progress", "review", "done"].map((status) => ({
      status,
      count: taskStats.find((t) => t._id === status)?.count || 0,
    })),
  });
});

export const getAdminAnalytics = asyncHandler(async (_req, res) => {
  const months = buildLast6MonthsSeries();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    usersByRole,
    verifiedUsers,
    suspendedUsers,
    projects,
    invoices,
    monthlyGMV,
    monthlySignups,
    recentAuditLogs,
  ] = await Promise.all([
    User.countDocuments(),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    User.countDocuments({ isVerified: true }),
    User.countDocuments({ status: "suspended" }),
    Project.find().lean(),
    Invoice.find({ status: "paid" }).lean(),
    Invoice.aggregate([
      { $match: { status: "paid", paidAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$paidAt" }, month: { $month: "$paidAt" } },
          gmv: { $sum: "$amount" },
          revenue: { $sum: "$platformFee" },
        },
      },
    ]),
    User.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          signups: { $sum: 1 },
        },
      },
    ]),
    AuditLog.find()
      .populate("actor", "name email role")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  const gmvMap = new Map(
    monthlyGMV.map((m) => [`${m._id.year}-${String(m._id.month).padStart(2, "0")}`, m])
  );
  const signupMap = new Map(
    monthlySignups.map((m) => [`${m._id.year}-${String(m._id.month).padStart(2, "0")}`, m])
  );

  const timeline = months.map((m) => ({
    month: m.label,
    gmv: gmvMap.get(m.key)?.gmv || 0,
    platformRevenue: gmvMap.get(m.key)?.revenue || 0,
    newUsers: signupMap.get(m.key)?.signups || 0,
  }));

  const categories = [
    "Full-Stack Web",
    "AI & Data",
    "Mobile Apps",
    "UI/UX Design",
    "Cloud & DevOps",
    "API & Backend",
  ].map((cat) => {
    const items = projects.filter((p) => p.category === cat);
    return {
      category: cat,
      count: items.length,
      totalBudget: items.reduce((s, p) => s + p.budget, 0),
    };
  });

  const totalGMV = invoices.reduce((s, i) => s + i.amount, 0);
  const platformRevenue = invoices.reduce((s, i) => s + i.platformFee, 0);
  const disputedProjects = projects.filter((p) => p.status === "disputed" || p.moderationStatus === "flagged").length;

  res.json({
    live: {
      onlineUsers: getOnlineUserCount(),
      timestamp: new Date().toISOString(),
    },
    kpis: {
      totalUsers,
      verifiedUsers,
      suspendedUsers,
      totalProjects: projects.length,
      activeProjects: projects.filter((p) => ["in_progress", "in_review"].includes(p.status)).length,
      disputedProjects,
      totalGMV,
      platformRevenue: Number(platformRevenue.toFixed(2)),
    },
    usersByRole: ["client", "freelancer", "admin"].map((r) => ({
      role: r,
      count: usersByRole.find((u) => u._id === r)?.count || 0,
    })),
    categories,
    timeline,
    recentAuditLogs,
  });
});
