import dotenv from "dotenv";
import pg from "pg";
import bcrypt from "bcryptjs";
import { faker } from "@faker-js/faker";
import { randomUUID } from "crypto";

dotenv.config({ path: "../.env" });

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const SEED_PASSWORD = process.env.SEED_USER_PASSWORD || "FinSight@123";

const ORG_ID = randomUUID();
const USER_COUNT = 10;
const ACCOUNT_COUNT = 30;
const TRANSACTION_COUNT = 10000;

const bankNames = [
    "HDFC Bank",
    "ICICI Bank",
    "State Bank of India",
    "Axis Bank",
    "Kotak Mahindra Bank",
    "Federal Bank",
    "IDFC First Bank",
];

const accountTypes = [
    "CHECKING",
    "SAVINGS",
    "CASH",
    "CREDIT_CARD",
    "INVESTMENT",
] as const;

const expenseCategories = [
    "Food & Dining",
    "Groceries",
    "Transportation",
    "Shopping",
    "Healthcare",
    "Education",
    "Entertainment",
    "Rent",
    "Utilities",
    "Subscriptions",
    "Travel",
    "Insurance",
    "Personal Care",
    "Fuel",
    "Other Expenses",
];

const incomeCategories = [
    "Salary",
    "Freelance",
    "Business Income",
    "Investment Returns",
    "Interest",
    "Rental Income",
    "Other Income",
];

const merchants = [
    "Amazon",
    "Flipkart",
    "Swiggy",
    "Zomato",
    "Uber",
    "Ola",
    "Netflix",
    "Spotify",
    "BigBasket",
    "DMart",
    "Reliance Digital",
    "Apollo Pharmacy",
    "Indian Oil",
    "MakeMyTrip",
];

async function main() {
    console.log("Generating FinSight synthetic data...");
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // 1. USERS
        const sharedPasswordHash = await bcrypt.hash(SEED_PASSWORD, 12);
        const users = Array.from({ length: USER_COUNT }, (_, idx) => ({
            id: randomUUID(),
            username: `${faker.internet.username().slice(0, 42)}_${idx}`,
            email: `${idx}_${faker.internet.email().toLowerCase()}`,
            firstName: faker.person.firstName(),
            lastName: faker.person.lastName(),
            passwordHash: sharedPasswordHash,
        }));

        for (const u of users) {
            await client.query(
                `INSERT INTO users (id, username, email, first_name, last_name, password_hash, status)
                 VALUES ($1, $2, $3, $4, $5, $6, 'active')`,
                [u.id, u.username, u.email, u.firstName, u.lastName, u.passwordHash]
            );
        }

        // 2. ORGANIZATION
        await client.query(
            `INSERT INTO organizations (id, name, slug, status, created_by)
             VALUES ($1, $2, $3, 'active', $4)`,
            [
                ORG_ID,
                "FinSight Demo Organization",
                `finsight-demo-${ORG_ID.slice(0, 8)}`,
                users[0]!.id,
            ]
        );

        // 3. ORGANIZATION MEMBERS
        for (const [index, user] of users.entries()) {
            await client.query(
                `INSERT INTO organization_members (user_id, organization_id, role, status)
                 VALUES ($1, $2, $3, 'active')`,
                [user.id, ORG_ID, index === 0 ? "owner" : "member"]
            );
        }

        // 4. ACCOUNT TYPES & ACCOUNTS
        const accountTypeIds = new Map<string, string>();
        for (const typeName of accountTypes) {
            const existing = await client.query<{ id: string }>(
                `SELECT id FROM account_types WHERE UPPER(name) = UPPER($1) LIMIT 1`,
                [typeName]
            );
            if (existing.rows[0]?.id) {
                accountTypeIds.set(typeName, existing.rows[0].id);
            } else {
                const inserted = await client.query<{ id: string }>(
                    `INSERT INTO account_types (name) VALUES ($1) RETURNING id`,
                    [typeName]
                );
                accountTypeIds.set(typeName, inserted.rows[0]!.id);
            }
        }

        const accounts = Array.from({ length: ACCOUNT_COUNT }, (_, index) => {
            const type = faker.helpers.arrayElement(accountTypes);
            return {
                id: randomUUID(),
                organizationId: ORG_ID,
                accountTypeId: accountTypeIds.get(type)!,
                name: `${type} Account ${index + 1}`,
                accountType: type,
                institutionName: faker.helpers.arrayElement(bankNames),
                accountNumberMasked: `•••• ${faker.string.numeric(4)}`,
                currency: "INR",
                openingBalance: faker.number.float({
                    min: 5000,
                    max: 500000,
                    fractionDigits: 2,
                }),
            };
        });

        for (const acc of accounts) {
            await client.query(
                `INSERT INTO accounts (id, organization_id, account_type_id, account_type, name, institution_name, account_number_masked, currency, status)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'ACTIVE')`,
                [
                    acc.id,
                    acc.organizationId,
                    acc.accountTypeId,
                    acc.accountType,
                    acc.name,
                    acc.institutionName,
                    acc.accountNumberMasked,
                    acc.currency,
                ]
            );
        }

        // 5. CATEGORIES
        const categories = [
            ...expenseCategories.map((name) => ({
                id: randomUUID(),
                organizationId: ORG_ID,
                name,
                type: "EXPENSE" as const,
            })),
            ...incomeCategories.map((name) => ({
                id: randomUUID(),
                organizationId: ORG_ID,
                name,
                type: "INCOME" as const,
            })),
        ];

        for (const cat of categories) {
            await client.query(
                `INSERT INTO categories (id, organization_id, name, type, is_default, is_active)
                 VALUES ($1, $2, $3, $4, true, true)`,
                [cat.id, cat.organizationId, cat.name, cat.type]
            );
        }

        // 6. TRANSACTIONS (batched inserts)
        const accountBalances = new Map(
            accounts.map((account) => [account.id, account.openingBalance])
        );
        const expenseRecords = categories.filter((c) => c.type === "EXPENSE");
        const incomeRecords = categories.filter((c) => c.type === "INCOME");
        const now = new Date();

        const txRows: Array<{
            id: string;
            organizationId: string;
            accountId: string;
            categoryId: string;
            amount: number;
            currency: string;
            transactionType: "INCOME" | "EXPENSE";
            merchant: string;
            description: string;
            transactionDate: Date;
            source: string;
            status: string;
        }> = [];

        for (let i = 0; i < TRANSACTION_COUNT; i++) {
            const isIncome = Math.random() < 0.25;
            const account = faker.helpers.arrayElement(accounts);
            const categoryPool: Array<(typeof categories)[number]> = isIncome
                ? incomeRecords
                : expenseRecords;
            const category = faker.helpers.arrayElement(categoryPool);

            const amount = faker.number.float({
                min: 100,
                max: isIncome ? 150000 : 25000,
                fractionDigits: 2,
            });

            const date = faker.date.between({
                from: new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()),
                to: now,
            });

            const status = faker.helpers.arrayElement([
                "POSTED",
                "POSTED",
                "POSTED",
                "PENDING",
            ]);

            txRows.push({
                id: randomUUID(),
                organizationId: ORG_ID,
                accountId: account.id,
                categoryId: category.id,
                amount,
                currency: "INR",
                transactionType: isIncome ? "INCOME" : "EXPENSE",
                merchant: isIncome
                    ? faker.helpers.arrayElement([
                          "Employer Payroll",
                          "Freelance Client",
                          "Investment Provider",
                      ])
                    : faker.helpers.arrayElement(merchants),
                description: isIncome
                    ? "Income received"
                    : `Payment for ${category.name}`,
                transactionDate: date,
                source: faker.helpers.arrayElement(["MANUAL", "CSV", "API"]),
                status,
            });

            if (status === "POSTED") {
                const current = accountBalances.get(account.id)!;
                accountBalances.set(
                    account.id,
                    current + (isIncome ? amount : -amount)
                );
            }
        }

        const BATCH_SIZE = 500;
        for (let offset = 0; offset < txRows.length; offset += BATCH_SIZE) {
            const chunk = txRows.slice(offset, offset + BATCH_SIZE);
            const values: unknown[] = [];
            const placeholders = chunk
                .map((row, idx) => {
                    const base = idx * 12;
                    values.push(
                        row.id,
                        row.organizationId,
                        row.accountId,
                        row.categoryId,
                        row.amount.toFixed(2),
                        row.currency,
                        row.transactionType,
                        row.merchant,
                        row.description,
                        row.transactionDate,
                        row.source,
                        row.status
                    );
                    return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}::numeric, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}::timestamptz, $${base + 11}, $${base + 12})`;
                })
                .join(", ");

            await client.query(
                `INSERT INTO transactions (id, organization_id, account_id, category_id, amount, currency, transaction_type, merchant, description, transaction_date, source, status)
                 VALUES ${placeholders}`,
                values
            );
        }

        // 7. CURRENT ACCOUNT BALANCE SNAPSHOTS
        for (const account of accounts) {
            const balance = Math.max(0, accountBalances.get(account.id)!).toFixed(2);
            await client.query(
                `INSERT INTO account_balances (account_id, balance, available_balance, recorded_at, source)
                 VALUES ($1, $2::numeric, $2::numeric, $3::timestamptz, 'synthetic')`,
                [account.id, balance, now]
            );
        }

        await client.query("COMMIT");

        console.log("FinSight synthetic data generated!");
        console.log({
            organizationId: ORG_ID,
            ownerEmail: users[0]!.email,
            users: users.length,
            organizations: 1,
            accounts: accounts.length,
            categories: categories.length,
            transactions: txRows.length,
        });
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

main()
    .catch((error) => {
        console.error(error);
        process.exit(1);
    })
    .finally(async () => {
        await pool.end();
    });
