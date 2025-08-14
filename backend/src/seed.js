const User = require('./models/User');

async function ensurePredefinedUsersExist() {
	const predefinedUsers = [
		{ username: 'alice', displayName: 'Alice', password: 'password123' },
		{ username: 'bob', displayName: 'Bob', password: 'password123' },
	];

	for (const predefined of predefinedUsers) {
		let user = await User.findOne({ username: predefined.username });
		if (!user) {
			user = new User(predefined);
			await user.save();
			console.log(`Created user: ${predefined.username}`);
			continue;
		}

		const isMatch = await user.comparePassword(predefined.password).catch(() => false);
		if (!isMatch) {
			user.password = predefined.password;
			await user.save();
			console.log(`Reset password for user: ${predefined.username}`);
		}
	}
}

module.exports = { ensurePredefinedUsersExist };