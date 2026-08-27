/**
 * User model for KidLabs registration and profile data
 */
export class User {
  constructor(data = {}) {
    this.id = data.id || '';
    this.email = (data.email || '').trim().toLowerCase();
    this.name = (data.name || '').trim();
    this.fname = (data.fname || this.name.split(/\s+/)[0] || '').trim();
    this.lname = (data.lname || this.name.split(/\s+/).slice(1).join(' ') || '').trim();
    this.phone = (data.phone || '').trim();
    this.city = (data.city || '').trim();
    this.profileImage = data.profileImage || '';
    this.isAdmin = data.isAdmin || false;
    this.role = data.role || (this.isAdmin ? 'super_admin' : 'legacy');
    this.organizerId = data.organizerId || '';
    this.createdAt = data.createdAt || new Date().toISOString();
    this.lastLoginAt = data.lastLoginAt || null;
    this.lastUpdated = data.lastUpdated || new Date().toISOString();
  }

  getDisplayName() {
    return this.name || this.email.split('@')[0] || 'User';
  }

  getInitials() {
    if (this.name) {
      return this.name
        .split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2);
    }
    return this.email[0]?.toUpperCase() || 'U';
  }

  /**
   * Object ready to store in Firebase Realtime Database
   */
  toFirebaseObject() {
    return {
      email: this.email,
      name: this.name,
      fname: this.fname,
      lname: this.lname,
      phone: this.phone,
      city: this.city,
      profileImage: this.profileImage,
      isAdmin: this.isAdmin,
      role: this.role,
      organizerId: this.organizerId,
      createdAt: this.createdAt,
      lastLoginAt: this.lastLoginAt,
      lastUpdated: this.lastUpdated,
    };
  }

  /**
   * Safe object for UI / auth context (no password)
   */
  toPublicObject() {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      phone: this.phone,
      city: this.city,
      profileImage: this.profileImage,
      isAdmin: this.isAdmin,
      role: this.role,
      organizerId: this.organizerId,
      createdAt: this.createdAt,
      lastLoginAt: this.lastLoginAt,
    };
  }
}

export default User;
