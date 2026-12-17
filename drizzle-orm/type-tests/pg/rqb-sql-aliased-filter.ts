import pg from 'pg';
import { Expect } from 'type-tests/utils.ts';
import { drizzle } from '~/node-postgres/index.ts';
import { boolean, integer, pgTable, pgView, text } from '~/pg-core/index.ts';
import { defineRelations } from '~/relations.ts';
import { eq } from '~/sql/expressions/index.ts';
import { sql } from '~/sql/sql.ts';
import type { Equal } from '~/utils.ts';

// https://github.com/drizzle-team/drizzle-orm/issues/6820

const users = pgTable('users', {
	id: integer().primaryKey(),
	name: text().notNull(),
	active: boolean().notNull(),
});

const orders = pgTable('orders', {
	id: integer().primaryKey(),
	userId: integer().notNull(),
});

const userStats = pgView('user_stats').as((qb) =>
	qb
		.select({
			id: users.id,
			name: users.name,
			active: users.active,
			orderCount: sql<number>`(select count(*)::int from ${orders} where ${eq(orders.userId, users.id)})`.as(
				'order_count',
			),
			displayName: sql<string>`upper(${users.name})`.as('display_name'),
		})
		.from(users)
);

const relations = defineRelations({ users, orders, userStats }, (r) => ({
	userStats: {
		orders: r.many.orders({ from: r.userStats.id, to: r.orders.userId }),
	},
}));

const db = drizzle({ client: new pg.Client(), relations });

// Computed view fields are filtered by their SQL<T> type, both as bare values and as operators.
await db.query.userStats.findMany({
	where: {
		name: 'Ada',
		orderCount: 3,
		displayName: 'ADA',
		active: true,
	},
});
await db.query.userStats.findMany({
	where: {
		orderCount: { gt: 1, lte: 10 },
		displayName: { like: 'A%' },
	},
});
await db.query.userStats.findMany({
	where: {
		// @ts-expect-error - operator values are typed as number, not unknown
		orderCount: { gt: 'not a number' },
	},
});

{
	const rows = await db.query.userStats.findMany();
	Expect<
		Equal<
			typeof rows,
			{
				id: number;
				name: string;
				active: boolean;
				orderCount: number;
				displayName: string;
			}[]
		>
	>;
}

// Objects without relations go through TableFilterColumns, which has the same computed-field typing.
const plainStats = pgView('plain_stats').as((qb) =>
	qb
		.select({
			id: users.id,
			orderCount: sql<number>`(select count(*)::int from ${orders} where ${eq(orders.userId, users.id)})`.as(
				'order_count',
			),
		})
		.from(users)
);

const plainRelations = defineRelations({ users, orders, plainStats });
const plainDb = drizzle({ client: new pg.Client(), relations: plainRelations });

await plainDb.query.plainStats.findMany({
	where: { orderCount: 3 },
});
await plainDb.query.plainStats.findMany({
	where: {
		// @ts-expect-error - operator values are typed as number, not unknown
		orderCount: { gt: 'not a number' },
	},
});
