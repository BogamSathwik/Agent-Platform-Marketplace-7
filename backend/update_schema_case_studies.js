const db = require('./db');

async function updateSchema() {
    try {
        console.log('--- Starting Case Studies Schema Update ---');
        
        // 1. Add columns to aia_case_studies table
        const columnsToAdd = [
            { name: 'additional_revenue', type: 'DECIMAL(15,2) DEFAULT NULL' },
            { name: 'cost_savings', type: 'DECIMAL(15,2) DEFAULT NULL' },
            { name: 'implementation_cost', type: 'DECIMAL(15,2) DEFAULT NULL' },
            { name: 'operating_cost', type: 'DECIMAL(15,2) DEFAULT NULL' },
            { name: 'training_cost', type: 'DECIMAL(15,2) DEFAULT NULL' },
            { name: 'integration_cost', type: 'DECIMAL(15,2) DEFAULT NULL' },
            { name: 'other_expense', type: 'DECIMAL(15,2) DEFAULT NULL' },
            { name: 'net_financial_impact', type: 'DECIMAL(15,2) DEFAULT NULL' },
            { name: 'roi_percentage', type: 'DECIMAL(8,2) DEFAULT NULL' },
            { name: 'automation_percentage', type: 'DECIMAL(5,2) DEFAULT NULL' },
            { name: 'business_size', type: 'VARCHAR(255) DEFAULT NULL' },
            { name: 'department', type: 'VARCHAR(255) DEFAULT NULL' },
            { name: 'implementation_period', type: 'VARCHAR(255) DEFAULT NULL' },
            { name: 'human_involvement', type: 'TEXT DEFAULT NULL' },
            { name: 'before_metrics', type: 'TEXT DEFAULT NULL' },
            { name: 'after_metrics', type: 'TEXT DEFAULT NULL' }
        ];

        const [existingColumnsRows] = await db.query('SHOW COLUMNS FROM aia_case_studies');
        const existingColumnNames = existingColumnsRows.map(row => row.Field.toLowerCase());

        for (const col of columnsToAdd) {
            if (!existingColumnNames.includes(col.name.toLowerCase())) {
                console.log(`Adding column: ${col.name}`);
                await db.query(`ALTER TABLE aia_case_studies ADD COLUMN ${col.name} ${col.type}`);
            } else {
                console.log(`Column ${col.name} already exists.`);
            }
        }

        // 2. Let's update existing case studies with realistic values to showcase the improvements!
        console.log('--- Seeding/Updating Case Studies Data ---');

        // Let's get all case studies to see their IDs and names
        const [cases] = await db.query('SELECT case_study_id, business_name FROM aia_case_studies');
        console.log(`Found ${cases.length} case studies to update.`);

        for (const c of cases) {
            let updateSql = 'UPDATE aia_case_studies SET ';
            const params = [];

            // Let's seed based on business name
            if (c.business_name.includes('LL Manufacturing')) {
                updateSql += `
                    business_size = ?, department = ?, implementation_period = ?, human_involvement = ?,
                    additional_revenue = ?, cost_savings = ?, implementation_cost = ?, operating_cost = ?,
                    training_cost = ?, integration_cost = ?, other_expense = ?, net_financial_impact = ?,
                    roi_percentage = ?, automation_percentage = ?, before_metrics = ?, after_metrics = ?
                `;
                params.push(
                    '250 Employees (Mid-size)', 'Quality Assurance & Operations', '8 Weeks', 'Supervisors monitor dashboard reports and handle exceptions flagged by AI.',
                    0.00, 320000.00, 45000.00, 12000.00, 8000.00, 5000.00, 2000.00, 248000.00,
                    344.44, 85.00,
                    JSON.stringify({
                        employees: '12 QA Inspectors',
                        capacity: '1,500 units inspected per day',
                        hours: '480 manual hours per week',
                        cost: '₹180,000 / month',
                        error_rate: '4.8% defect rate',
                        other_kpi: 'Rework cost: ₹80,000 / month'
                    }),
                    JSON.stringify({
                        workforce_affected: 'QA inspectors upskilled to operations managers',
                        hours_saved: '380 hours per week',
                        productivity_improvement: '+40% inspection throughput',
                        error_reduction: 'Defect rate dropped to 1.1% (77% reduction)',
                        cost_reduction: '₹140,000 / month savings',
                        capacity_improvement: 'Inspections scaled to 3,000 units/day'
                    })
                );
            } else if (c.business_name.includes('Premier')) {
                updateSql += `
                    business_size = ?, department = ?, implementation_period = ?, human_involvement = ?,
                    additional_revenue = ?, cost_savings = ?, implementation_cost = ?, operating_cost = ?,
                    training_cost = ?, integration_cost = ?, other_expense = ?, net_financial_impact = ?,
                    roi_percentage = ?, automation_percentage = ?, before_metrics = ?, after_metrics = ?
                `;
                params.push(
                    '500 Employees (Enterprise)', 'Maintenance & Production Line', '12 Weeks', 'Engineers receive automated SMS alerts and perform preventive repairs.',
                    1200000.00, 850000.00, 150000.00, 30000.00, 20000.00, 15000.00, 5000.00, 1830000.00,
                    831.82, 90.00,
                    JSON.stringify({
                        employees: '25 Maintenance Engineers',
                        capacity: '92% line availability',
                        hours: '120 downtime hours / month',
                        cost: '₹500,000 / month downtime losses',
                        error_rate: '15 unplanned shutdowns / quarter',
                        other_kpi: 'Reactive repair time: 4.5 hours avg'
                    }),
                    JSON.stringify({
                        workforce_affected: 'Maintenance crew transitioned from reactive to predictive schedule',
                        hours_saved: '95 downtime hours / month saved',
                        productivity_improvement: '98.5% line availability',
                        error_reduction: 'Zero unplanned shutdowns in first quarter',
                        cost_reduction: '80% reduction in emergency parts procurement costs',
                        capacity_improvement: '12% increase in monthly production throughput'
                    })
                );
            } else if (c.business_name.includes('Maria Store')) {
                updateSql += `
                    business_size = ?, department = ?, implementation_period = ?, human_involvement = ?,
                    additional_revenue = ?, cost_savings = ?, implementation_cost = ?, operating_cost = ?,
                    training_cost = ?, integration_cost = ?, other_expense = ?, net_financial_impact = ?,
                    roi_percentage = ?, automation_percentage = ?, before_metrics = ?, after_metrics = ?
                `;
                params.push(
                    '8 Employees (Small Business)', 'Sales & Customer Engagement', '3 Weeks', 'Owner reviews and approves discount campaigns generated by Content Promoter.',
                    150000.00, 15000.00, 10000.00, 2000.00, 1500.00, 1000.00, 500.00, 150000.00,
                    1000.00, 60.00,
                    JSON.stringify({
                        employees: '3 Sales Assistants',
                        capacity: '120 visitors per day average',
                        hours: '15 hours/week manual text notifications',
                        cost: '₹12,000 / month marketing tools',
                        error_rate: 'No customer retention system',
                        other_kpi: 'Repeat customer rate: 12%'
                    }),
                    JSON.stringify({
                        workforce_affected: 'Sales staff focused on in-store customer support',
                        hours_saved: '12 hours/week saved',
                        productivity_improvement: '30% higher repeat visitor rate',
                        error_reduction: 'Zero missed festival promotional updates',
                        cost_reduction: 'Decreased third-party flyer print costs by ₹5,000/month',
                        capacity_improvement: 'Repeat customer rate reached 35%'
                    })
                );
            } else if (c.business_name.includes('Merlot')) {
                updateSql += `
                    business_size = ?, department = ?, implementation_period = ?, human_involvement = ?,
                    additional_revenue = ?, cost_savings = ?, implementation_cost = ?, operating_cost = ?,
                    training_cost = ?, integration_cost = ?, other_expense = ?, net_financial_impact = ?,
                    roi_percentage = ?, automation_percentage = ?, before_metrics = ?, after_metrics = ?
                `;
                params.push(
                    '15 Employees (Retail Store)', 'Inventory Control & Sales', '4 Weeks', 'Store manager reviews dynamic pricing recommendations twice a week.',
                    450000.00, 80000.00, 25000.00, 5000.00, 3000.00, 2000.00, 1000.00, 494000.00,
                    1372.22, 75.00,
                    JSON.stringify({
                        employees: '2 Inventory Staff',
                        capacity: '1,200 SKUs managed manually',
                        hours: '24 manual counting hours/week',
                        cost: '₹40,000 / month stockout lost sales',
                        error_rate: '8% inventory mismatch',
                        other_kpi: 'Stockout frequency: 18 times/month'
                    }),
                    JSON.stringify({
                        workforce_affected: 'Inventory handlers transitioned to online dispatch helpers',
                        hours_saved: '20 counting hours/week saved',
                        productivity_improvement: 'Inventory tracking is 100% real-time',
                        error_reduction: 'Inventory mismatch down to < 0.5%',
                        cost_reduction: '₹35,000 / month in reduced shrinkage/waste',
                        capacity_improvement: 'Capacity to manage up to 5,000 SKUs seamlessly'
                    })
                );
            } else if (c.business_name.includes('Dart Dental')) {
                updateSql += `
                    business_size = ?, department = ?, implementation_period = ?, human_involvement = ?,
                    additional_revenue = ?, cost_savings = ?, implementation_cost = ?, operating_cost = ?,
                    training_cost = ?, integration_cost = ?, other_expense = ?, net_financial_impact = ?,
                    roi_percentage = ?, automation_percentage = ?, before_metrics = ?, after_metrics = ?
                `;
                params.push(
                    '12 Staff (Medical Practice)', 'Reception & Patient Administration', '5 Weeks', 'Nurses inspect scanned paper records, check AI transcription errors, and sign off.',
                    280000.00, 140000.00, 35000.00, 8000.00, 4000.00, 3000.00, 1000.00, 363000.00,
                    711.76, 80.00,
                    JSON.stringify({
                        employees: '3 Receptionists',
                        capacity: '35 patients scheduled per day',
                        hours: '15 hours per week filling digital records from scan',
                        cost: '₹45,000 / month staff overhead',
                        error_rate: '15% appointment no-show rate',
                        other_kpi: 'Registration wait time: 18 minutes'
                    }),
                    JSON.stringify({
                        workforce_affected: 'Front desk staff freed from filing tasks to assist patients',
                        hours_saved: '13 reception hours/week saved',
                        productivity_improvement: 'Appointment scheduling is 95% automated',
                        error_reduction: 'No-show rate dropped to 3% (80% reduction)',
                        cost_reduction: 'No-shows recovery saved ₹80,000 / month',
                        capacity_improvement: 'Wait time dropped to 4 minutes; schedules up to 50 patients/day'
                    })
                );
            } else if (c.business_name.includes('Tapovan Resort')) {
                updateSql += `
                    business_size = ?, department = ?, implementation_period = ?, human_involvement = ?,
                    additional_revenue = ?, cost_savings = ?, implementation_cost = ?, operating_cost = ?,
                    training_cost = ?, integration_cost = ?, other_expense = ?, net_financial_impact = ?,
                    roi_percentage = ?, automation_percentage = ?, before_metrics = ?, after_metrics = ?
                `;
                params.push(
                    '45 Employees (Hospitality)', 'Front Desk, Bookings & Accounting', '6 Weeks', 'Front desk staff handle complex VIP requests; AI handles standard FAQs and OTAs.',
                    850000.00, 320000.00, 75000.00, 15000.00, 10000.00, 8000.00, 2000.00, 960000.00,
                    872.73, 85.00,
                    JSON.stringify({
                        employees: '6 Booking Assistants',
                        capacity: '120 room nights managed across 5 platforms',
                        hours: '45 hours/week manual reconciliation',
                        cost: '₹90,000 / month in duplicate booking refunds',
                        error_rate: '4% overbooking rate due to platform lag',
                        other_kpi: 'Avg WhatsApp guest reply: 28 minutes'
                    }),
                    JSON.stringify({
                        workforce_affected: 'Booking agents upskilled to experience coordinators',
                        hours_saved: '40 reconciliation hours/week saved',
                        productivity_improvement: 'Direct WhatsApp booking conversion up by 35%',
                        error_reduction: 'Overbooking rate reduced to 0%',
                        cost_reduction: 'Zero booking refund losses',
                        capacity_improvement: 'Guest satisfaction score increased from 4.1 to 4.8/5'
                    })
                );
            } else {
                // Generic fallback for others
                updateSql += `
                    business_size = ?, department = ?, implementation_period = ?, human_involvement = ?,
                    additional_revenue = ?, cost_savings = ?, implementation_cost = ?, operating_cost = ?,
                    training_cost = ?, integration_cost = ?, other_expense = ?, net_financial_impact = ?,
                    roi_percentage = ?, automation_percentage = ?, before_metrics = ?, after_metrics = ?
                `;
                params.push(
                    '20 Employees', 'General Operations', '4 Weeks', 'Staff monitor dashboard reports and handle exceptions.',
                    100000.00, 50000.00, 15000.00, 3000.00, 2000.00, 1000.00, 500.00, 128500.00,
                    642.50, 70.00,
                    JSON.stringify({
                        employees: '5 Operators',
                        capacity: 'Varies',
                        hours: '20 hours/week manual tasks',
                        cost: '₹30,000 / month operational expense',
                        error_rate: '5% process error rate',
                        other_kpi: 'Cycle time: 24 hours'
                    }),
                    JSON.stringify({
                        workforce_affected: 'Staff reassigned to high-value customer service',
                        hours_saved: '15 hours/week saved',
                        productivity_improvement: '30% faster cycle time',
                        error_reduction: 'Error rate reduced to < 1%',
                        cost_reduction: '₹20,000 / month operational savings',
                        capacity_improvement: 'Scaled capacity by 50%'
                    })
                );
            }

            updateSql += ' WHERE case_study_id = ?';
            params.push(c.case_study_id);

            await db.query(updateSql, params);
            console.log(`Updated case study: ${c.business_name}`);
        }

        console.log('--- Case Studies Schema Update Successful ---');
        process.exit(0);
    } catch (err) {
        console.error('Error updating case studies schema:', err);
        process.exit(1);
    }
}

updateSchema();
