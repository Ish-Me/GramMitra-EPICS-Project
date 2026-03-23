const router = require("express").Router();
const auth = require("../Middleware/authMiddleware");

const {
    createComplaint,
    getUserComplaints,
    getAllComplaints,
    updateStatus
} = require("../Controllers/complaintController");

router.post("/", auth, createComplaint);
router.get("/my", auth, getUserComplaints);
router.get("/", auth, getAllComplaints);
router.put("/:id", auth, updateStatus);

module.exports = router;