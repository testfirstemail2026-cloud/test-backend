import db from '../models/index.js';

const User = db.user;

const getWishlist = async (req, res) => {
  try {
    const user = await User.findById(req.userId).populate('wishlist');
    return res.json({ success: true, data: user?.wishlist || [] });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to fetch wishlist.' });
  }
};

const addToWishlist = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { $addToSet: { wishlist: req.body.productId } },
      { new: true }
    ).populate('wishlist');
    return res.json({ success: true, message: 'Added to wishlist', data: user.wishlist });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

const removeFromWishlist = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.userId,
      { $pull: { wishlist: req.params.productId } },
      { new: true }
    ).populate('wishlist');
    return res.json({ success: true, message: 'Removed from wishlist', data: user.wishlist });
  } catch {
    return res.status(500).json({ success: false, message: 'Failed to remove from wishlist.' });
  }
};

export default { getWishlist, addToWishlist, removeFromWishlist };
