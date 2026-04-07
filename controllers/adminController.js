const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const WorkReport = require('../models/WorkReport');
const Ticket = require('../models/Ticket');

// @desc    Get dashboard KPI stats
// @route   GET /api/admin/dashboard
// @access  Admin
const getDashboardStats = async (req, res) => {
  try {
    const [
      totalClients,
      totalEmployees,
      activeProjects,
      pendingTasks,
      completedTasks,
      pendingReports,
      openTickets,
      projects,
    ] = await Promise.all([
      User.countDocuments({ role: 'client', isActive: true }),
      User.countDocuments({ role: 'employee', isActive: true }),
      Project.countDocuments({ status: 'active' }),
      Task.countDocuments({ status: 'pending' }),
      Task.countDocuments({ status: 'completed' }),
      WorkReport.countDocuments({ status: 'pending' }),
      Ticket.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
      Project.find({}, 'budget'),
    ]);

    const totalRevenue = projects.reduce((sum, p) => sum + (p.budget || 0), 0);

    res.json({
      success: true,
      data: {
        totalClients,
        totalEmployees,
        activeProjects,
        pendingTasks,
        completedTasks,
        pendingReports,
        openTickets,
        totalRevenue,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get employee performance stats
// @route   GET /api/admin/employee-performance
// @access  Admin
const getEmployeePerformance = async (req, res) => {
  try {
    const employees = await User.find({ role: 'employee', isActive: true }).select('-password');

    const performanceData = await Promise.all(
      employees.map(async (employee) => {
        const [totalTasks, completedTasks, inProgressTasks, pendingTasks, totalReports, approvedReports] =
          await Promise.all([
            Task.countDocuments({ assignedTo: employee._id }),
            Task.countDocuments({ assignedTo: employee._id, status: 'completed' }),
            Task.countDocuments({ assignedTo: employee._id, status: 'in_progress' }),
            Task.countDocuments({ assignedTo: employee._id, status: 'pending' }),
            WorkReport.countDocuments({ submittedBy: employee._id }),
            WorkReport.countDocuments({ submittedBy: employee._id, status: 'approved' }),
          ]);

        const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        return {
          employee: {
            _id: employee._id,
            name: employee.name,
            email: employee.email,
            department: employee.department,
            avatar: employee.avatar,
          },
          tasks: {
            total: totalTasks,
            completed: completedTasks,
            inProgress: inProgressTasks,
            pending: pendingTasks,
            completionRate,
          },
          reports: {
            total: totalReports,
            approved: approvedReports,
          },
        };
      })
    );

    res.json({ success: true, data: performanceData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get client overview
// @route   GET /api/admin/client-overview
// @access  Admin
const getClientOverview = async (req, res) => {
  try {
    const clients = await User.find({ role: 'client', isActive: true }).select('-password');

    const overviewData = await Promise.all(
      clients.map(async (client) => {
        const projects = await Project.find({ client: client._id });
        const projectIds = projects.map((p) => p._id);

        const [totalTasks, completedTasks, openTickets] = await Promise.all([
          Task.countDocuments({ project: { $in: projectIds } }),
          Task.countDocuments({ project: { $in: projectIds }, status: 'completed' }),
          Ticket.countDocuments({ raisedBy: client._id, status: { $in: ['open', 'in_progress'] } }),
        ]);

        const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
        const totalBudget = projects.reduce((sum, p) => sum + (p.budget || 0), 0);

        const projectsByStatus = {
          active: projects.filter((p) => p.status === 'active').length,
          completed: projects.filter((p) => p.status === 'completed').length,
          on_hold: projects.filter((p) => p.status === 'on_hold').length,
          cancelled: projects.filter((p) => p.status === 'cancelled').length,
        };

        return {
          client: {
            _id: client._id,
            name: client.name,
            email: client.email,
            clientCompany: client.clientCompany,
            phone: client.phone,
          },
          projects: {
            total: projects.length,
            ...projectsByStatus,
          },
          tasks: {
            total: totalTasks,
            completed: completedTasks,
            completionRate,
          },
          openTickets,
          totalBudget,
        };
      })
    );

    res.json({ success: true, data: overviewData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getDashboardStats, getEmployeePerformance, getClientOverview };
