const Complaint = require("../Models/Complaint");

// Create Complaint
exports.createComplaint = async (req, res) => {
    const { category, location, description } = req.body;

    if (!category || !location || !description)
        return res.status(400).json({ msg: "All fields required" });

    const complaint = await Complaint.create({
        user: req.user.id,
        category,
        location,
        description
    });

    res.json(complaint);
};

// Get user complaints
exports.getUserComplaints = async (req, res) => {
    const complaints = await Complaint.find({ user: req.user.id });
    res.json(complaints);
};

// Admin: get all complaints
exports.getAllComplaints = async (req, res) => {
    const complaints = await Complaint.find().populate("user");
    res.json(complaints);
};

// Update status
exports.updateStatus = async (req, res) => {
    const complaint = await Complaint.findById(req.params.id);
    complaint.status = req.body.status;
    await complaint.save();
    res.json(complaint);
};