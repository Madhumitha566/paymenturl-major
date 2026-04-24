import Tenant from '../models/Tenant.js'
import Room from '../models/Room.js';

// CREATE TENANT
export const createTenant = async (req, res) => {
  try {
    const newTenant = new Tenant(req.body);
    const savedTenant = await newTenant.save();
    res.status(201).json(savedTenant);
  } catch (error) {
    console.error("Create Tenant Error:", error);
    res.status(400).json({ message: "Failed to create tenant", error: error.message });
  }
};
export const getTenant= async (req, res) => {
  try {
    const tenant = await Tenant.find().populate('currentRoom'); 
    res.status(200).json(tenant);   
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

// UPDATE TENANT
export const updateTenant= async (req, res) => {
  try {
    const { id } = req.params; // Get ID from URL
    const updatedData = req.body; // Get new data from frontend

    const tenant = await Tenant.findByIdAndUpdate(
      id, 
      updatedData, 
      { new: true, runValidators: true } // 'new: true' returns the modified document
    );

    if (!tenant) return res.status(404).json({ message: "tenant not found" });
    res.status(200).json(tenant);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE TENANT
export const deleteTenant= async (req, res) => {
  try {
    const { id } = req.params;

    const tenant = await Tenant.findByIdAndDelete(id);

    if (!tenant) return res.status(404).json({ message: "tenant not found" });

    res.status(200).json({ message: "tenant deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
export const availableRoom=async (req, res) => {
  try {
    // Only fetch rooms that are 'Available' and have space (occupancy < capacity)
    const availableRooms = await Room.find({ 
      status: 'Available',
      $expr: { $lt: ["$occupancy", "$capacity"] } 
    });
    res.json(availableRooms);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}