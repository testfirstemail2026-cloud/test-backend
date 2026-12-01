import crypto from 'crypto';
import db from '../models/index.js';
import { escapeRegex } from '../utils/helpers.js';

const { user: User, order: Order } = db;

const getCustomers = async (req, res) => {
  try {
    const filter = { role: 'user' };
    if (req.query.search) {
      const safe = escapeRegex(req.query.search);
      filter.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { email: { $regex: safe, $options: 'i' } },
        { phone: { $regex: safe, $options: 'i' } },
      ];
    }

    const users = await User.find(filter).select('-password').sort({ createdAt: -1 }).limit(250).lean();
    return res.json({ success: true, data: users });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to fetch customers.' });
  }
};

const getCustomerById = async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.params.id, role: 'user' }).select('-password').lean();
    if (!user) return res.status(404).json({ success: false, message: 'Customer not found.' });
    const orders = await Order.find({
      $or: [{ user: user._id }, { 'shippingAddress.email': user.email }],
    }).sort({ createdAt: -1 });
    return res.json({ success: true, data: { ...user, orders } });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to fetch customer.' });
  }
};

const createCustomer = async (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ success: false, message: 'Customer email already exists.' });

    const tempPassword = req.body.password || crypto.randomBytes(12).toString('hex');
    const created = await User.create({
      name: req.body.name,
      email,
      phone: req.body.phone || '',
      addresses: req.body.addresses || [],
      password: tempPassword,
      role: 'user',
    });

    const out = created.toObject();
    delete out.password;
    return res.status(201).json({ success: true, message: 'Customer created', data: out });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const updateCustomer = async (req, res) => {
  try {
    const update = {};
    for (const k of ['name', 'email', 'phone', 'addresses', 'isActive']) {
      if (req.body[k] !== undefined) update[k] = req.body[k];
    }
    const updated = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'user' },
      { $set: update },
      { new: true, runValidators: true }
    ).select('-password');

    if (!updated) return res.status(404).json({ success: false, message: 'Customer not found.' });
    return res.json({ success: true, message: 'Customer updated', data: updated });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const deleteCustomer = async (req, res) => {
  try {
    const removed = await User.findOneAndDelete({ _id: req.params.id, role: 'user' });
    if (!removed) return res.status(404).json({ success: false, message: 'Customer not found.' });
    return res.json({ success: true, message: 'Customer removed' });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to delete customer.' });
  }
};

export default { getCustomers, getCustomerById, createCustomer, updateCustomer, deleteCustomer };
