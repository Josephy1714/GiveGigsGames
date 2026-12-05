(() => {
    'use strict';

    const COST_DAYS = 30;
    const ESTIMATED_ANNUAL_MILES = 6000;
    const LEASE_ANNUAL_MILES = 10000;
    const LEASE_OVERAGE = 0.25;
    const LEASE_WEAR_GRACE_MILES = 50;
    const LEASE_WEAR_RATE = 1.50;
    const LEASE_WEAR_CAP = 350;
    const LEASE_ACQUISITION = 395;
    const LEASE_DISPOSITION = 175;
    const FUEL_PRICE = 3.60;
    const SALES_TAX = 0.06;
    const TITLE_FEE = 90;
    const TERMS = { finance: [36, 48, 60], lease: [24, 36] };
    const OFFERS = [
        { id: 'sedan', name: 'Capitol Mag-Sedan', description: 'An affordable used sedan with a higher upkeep allowance.', price: 3200, mpg: 32, insurance: 62, registration: 7, maintenance: 43, service: 135, repair: 320, leaseAvailable: false },
        { id: 'coupe', name: 'Potomac GT-99', description: 'A newer two-door coupe available to buy or lease.', price: 11200, mpg: 34, insurance: 88, registration: 10, maintenance: 27, service: 105, repair: 230, leaseAvailable: true },
        { id: 'suv', name: 'K-Street Exec SUV', description: 'A roomier vehicle with higher fuel and ownership costs.', price: 17400, mpg: 26, insurance: 112, registration: 13, maintenance: 32, service: 145, repair: 300, leaseAvailable: true }
    ];

    const money = value => Math.round(value * 100) / 100;
    const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
    const fmt = amount => formatter.format(amount);
    const fail = message => ({ ok: false, message });
    const findOffer = id => OFFERS.find(offer => offer.id === id);

    function parseAmount(value) {
        if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(value.trim()))) return null;
        const amount = Number(value);
        return Number.isFinite(amount) && amount >= 0 && money(amount) === amount ? amount : null;
    }

    function initial() {
        return { vehicle: null, vehicleChargesDue: 0, lastTravel: null };
    }

    function valid(state) {
        const nonnegative = value => Number.isFinite(value) && value >= 0;
        const v = state.vehicle;
        return nonnegative(state.vehicleChargesDue) &&
            (state.lastTravel === null || (state.lastTravel &&
                ['car', 'walk'].includes(state.lastTravel.mode) &&
                ['minutes', 'energy', 'cost', 'distance'].every(key => nonnegative(state.lastTravel[key]))
            )) &&
            (v === null || (v && findOffer(v.id) && ['cash', 'finance', 'lease'].includes(v.mode) &&
                ['acquiredDay', 'mileage', 'balance', 'unpaidInterest', 'apr', 'term', 'payment',
                    'nextCostsDay', 'nextDue', 'installments', 'pastDue', 'residual', 'leaseEndDay',
                    'mileageAllowance', 'serviceDue', 'repairDue', 'fuelSpent'].every(key => nonnegative(v[key])) &&
                (v.leaseWearMiles === undefined || nonnegative(v.leaseWearMiles)) &&
                v.unpaidInterest <= v.balance && v.serviceDue + v.repairDue <= state.vehicleChargesDue + 0.005
            ));
    }

    function amortize(principal, apr, term) {
        const rate = apr / 12;
        const payment = money(principal * rate / (1 - (1 + rate) ** -term));
        let balance = principal;
        let total = 0;
        for (let month = 1; month <= term; month += 1) {
            balance = money(balance + money(balance * rate));
            const installment = month === term ? balance : Math.min(payment, balance);
            balance = money(balance - installment);
            total = money(total + installment);
        }
        return { payment, total, interest: money(total - principal) };
    }

    function costs(offer, month) {
        return {
            base: offer.insurance + offer.registration + offer.maintenance,
            service: month % 6 === 0 ? offer.service : 0,
            repair: month % 14 === 0 ? offer.repair : 0
        };
    }

    function fuelCost(offer, miles) {
        return money(miles / offer.mpg * FUEL_PRICE);
    }

    function valuation(offer, day, vehicle) {
        if (vehicle.mode === 'lease') return 0;
        const months = (day - vehicle.acquiredDay) / COST_DAYS;
        const ageFactor = 0.88 ** (months / 12);
        const mileageFactor = 0.99 ** (vehicle.mileage / 1000);
        return money(Math.max(offer.price * 0.15, offer.price * ageFactor * mileageFactor));
    }

    function leaseMileageFee(vehicle, day) {
        const elapsed = Math.min(vehicle.term, Math.max(1, (day - vehicle.acquiredDay) / COST_DAYS));
        const mileageAllowed = vehicle.mileageAllowance / vehicle.term * elapsed;
        return money(Math.max(0, vehicle.mileage - mileageAllowed) * LEASE_OVERAGE);
    }

    function creditAprDelta(creditScore) {
        if (!Number.isFinite(creditScore)) return 0;
        if (creditScore >= 740) return -0.012;
        if (creditScore >= 700) return -0.005;
        if (creditScore >= 660) return 0;
        if (creditScore >= 600) return 0.018;
        return 0.036;
    }

    function tcoBreakdown(quote) {
        if (!quote || !Number.isFinite(quote.price)) return null;
        const horizon = 36;
        const financing = quote.mode === 'finance'
            ? money((quote.interest ?? 0) + (quote.salesTax ?? 0) + (quote.titleFee ?? 0))
            : quote.mode === 'lease'
                ? money((quote.acquisitionFee ?? 0) + (quote.dispositionFee ?? 0))
                : money((quote.salesTax ?? 0) + (quote.titleFee ?? 0));
        const depreciation = quote.mode === 'lease'
            ? money(Math.max(0, ((quote.totalPurchaseCost ?? 0) - financing) * (horizon / (quote.term || horizon))))
            : money(quote.price * (1 - 0.88 ** (horizon / 12)));
        const months = quote.projectionMonths || horizon;
        const scale = horizon / months;
        const insurance = money((quote.insurance ?? 0) * horizon);
        const fuel = money((quote.estimatedMonthlyFuel ?? 0) * horizon);
        const maintenance = money(Math.max(0, (quote.projectedRunningCost ?? 0) * scale - insurance - fuel));
        const total36Mo = money(depreciation + financing + insurance + fuel + maintenance);
        return { depreciation, financing, insurance, fuel, maintenance, total36Mo, horizon };
    }

    function create({ getState, record, finish, getBudget, maxMinutes }) {
        function quoteVehicle(id, mode, options = {}) {
            const offer = findOffer(id);
            if (!offer || !['cash', 'finance', 'lease'].includes(mode)) return fail('Choose an available car and purchase method.');
            if (mode === 'lease' && !offer.leaseAvailable) return fail('This model is available for purchase or financing.');
            const state = getState();
            const budget = getBudget();
            const term = mode === 'cash' ? 0 : Number(options?.term || (mode === 'finance' ? 48 : 24));
            if (mode !== 'cash' && !TERMS[mode].includes(term)) return fail('Choose an available term.');
            const minimumDown = mode === 'finance' ? money(offer.price * 0.15) : 0;
            const downPayment = mode === 'finance'
                ? parseAmount(options?.downPayment === undefined || options?.downPayment === '' ? minimumDown : options.downPayment)
                : mode === 'cash' ? offer.price : 0;
            if (mode === 'finance' && (downPayment === null || downPayment < minimumDown || downPayment > offer.price - 500)) {
                return fail(`Enter a down payment between ${fmt(minimumDown)} and ${fmt(offer.price - 500)}.`);
            }

            const financed = mode === 'finance';
            const leased = mode === 'lease';
            const projectionMonths = term || 36;
            const amountFinanced = financed ? money(offer.price - downPayment) : 0;
            const baseApr = financed ? { 36: 0.069, 48: 0.079, 60: 0.089 }[term] : null;
            const apr = financed ? money(Math.max(0.039, baseApr + creditAprDelta(budget.creditScore))) : null;
            const schedule = financed ? amortize(amountFinanced, apr, term) : { payment: 0, total: 0, interest: 0 };
            const residual = leased ? money(offer.price * (term === 24 ? 0.65 : 0.54)) : 0;
            const leaseBeforeTax = leased ? (offer.price - residual) / term + (offer.price + residual) * 0.0022 : 0;
            const payment = leased ? money(leaseBeforeTax * (1 + SALES_TAX)) : schedule.payment;
            const salesTax = leased ? 0 : money(offer.price * SALES_TAX);
            const acquisitionFee = leased ? LEASE_ACQUISITION : 0;
            const dueAtSigning = money(downPayment + salesTax + TITLE_FEE + acquisitionFee + (leased ? payment : 0));
            const totalPurchaseCost = money(dueAtSigning + (leased ? payment * (term - 1) + LEASE_DISPOSITION : schedule.total));
            const estimatedMonthlyFuel = fuelCost(offer, ESTIMATED_ANNUAL_MILES / 12);
            let projectedRunningCost = 0;
            for (let month = 1; month <= projectionMonths; month += 1) {
                const running = costs(offer, month);
                projectedRunningCost += running.base + running.service + (leased ? 0 : running.repair) + estimatedMonthlyFuel;
            }
            projectedRunningCost = money(projectedRunningCost);
            const monthlyOperating = money(projectedRunningCost / projectionMonths);
            const afterBills = budget.takeHome === null ? null : budget.takeHome - budget.householdBills - budget.personalPayment - monthlyOperating;
            const paymentLimit = afterBills === null ? null : money(Math.max(0, Math.min(budget.takeHome * 0.2, afterBills * 0.5)));
            const mileageAllowance = leased ? LEASE_ANNUAL_MILES * term / 12 : 0;
            const quote = {
                id, mode, price: offer.price, downPayment, minimumDown, dueAtSigning, apr, term, payment,
                total: totalPurchaseCost, interest: schedule.interest, amountFinanced, salesTax, titleFee: TITLE_FEE,
                taxRate: SALES_TAX, acquisitionFee, dispositionFee: leased ? LEASE_DISPOSITION : 0,
                residual, mileageAllowance, annualMiles: leased ? LEASE_ANNUAL_MILES : 0,
                overageRate: leased ? LEASE_OVERAGE : 0, firstDueDay: payment ? state.day + COST_DAYS : null,
                wearGraceMiles: leased ? LEASE_WEAR_GRACE_MILES : 0,
                wearRate: leased ? LEASE_WEAR_RATE : 0, wearCap: leased ? LEASE_WEAR_CAP : 0,
                reserve: state.savings, monthlyRunning: monthlyOperating, insurance: offer.insurance,
                registration: offer.registration, maintenance: offer.maintenance, leaseMoneyFactor: leased ? 0.0022 : null,
                estimatedAnnualMiles: ESTIMATED_ANNUAL_MILES, estimatedMonthlyFuel, fuelPrice: FUEL_PRICE,
                scheduledService: offer.service, scheduledRepair: leased ? 0 : offer.repair,
                totalPurchaseCost, projectedRunningCost, projectedTotalCost: money(totalPurchaseCost + projectedRunningCost),
                projectionMonths, estimatedTakeHome: budget.takeHome, paymentLimit,
                remainingAfterPayment: afterBills === null ? null : money(afterBills - payment)
            };
            quote.tco = tcoBreakdown(quote);
            if (state.vehicle) return { ...quote, ...fail('Settle your current vehicle contract before choosing another car.') };
            if (state.checking < dueAtSigning) return { ...quote, ...fail(`You need ${fmt(dueAtSigning)} in checking at signing.`) };
            if (mode !== 'cash') {
                if (afterBills === null) return { ...quote, ...fail('Choose a career so the dealer can estimate your take-home income.') };
                if (state.billsDue || state.vehicleChargesDue || state.loan?.pastDue) {
                    return { ...quote, ...fail('Clear overdue bills and payments before accepting a new vehicle contract.') };
                }
                if (payment > paymentLimit) {
                    return { ...quote, ...fail(`The dealer estimates you can cover a payment of ${fmt(paymentLimit)} per month after operating costs and current bills.`) };
                }
            }
            return {
                ...quote, ok: true,
                message: leased
                    ? 'The lease gives you use of the car. Return it at the end or pay the purchase option to own it.'
                    : 'You own the car. The running-cost estimate includes insurance, registration, fuel and scheduled upkeep.'
            };
        }

        function acquireVehicle(id, mode, options) {
            const quote = quoteVehicle(id, mode, options);
            if (!quote.ok) return quote;
            const state = getState();
            const leased = mode === 'lease';
            state.checking = money(state.checking - quote.dueAtSigning);
            state.vehicle = {
                id, mode, acquiredDay: state.day, mileage: 0, fuelSpent: 0, balance: quote.amountFinanced,
                unpaidInterest: 0, apr: quote.apr ?? 0, term: quote.term, payment: quote.payment,
                nextDue: quote.firstDueDay ?? 0, nextCostsDay: state.day + COST_DAYS, installments: leased ? 1 : 0,
                pastDue: 0, residual: quote.residual, leaseEndDay: leased ? state.day + quote.term * COST_DAYS : 0,
                mileageAllowance: quote.mileageAllowance, leaseWearMiles: 0, serviceDue: 0, repairDue: 0
            };
            record(`${findOffer(id).name} ${leased ? 'lease started' : 'purchased'}`, -quote.dueAtSigning);
            return finish(`${findOffer(id).name} acquired. You paid ${fmt(quote.dueAtSigning)} at signing.`);
        }

        function quoteVehicleExit(action) {
            const state = getState();
            const vehicle = state.vehicle;
            if (!vehicle) return fail('You have no active vehicle.');
            const offer = findOffer(vehicle.id);
            if (action === 'sell' && vehicle.mode !== 'lease') {
                const saleValue = valuation(offer, state.day, vehicle);
                const equity = money(saleValue - vehicle.balance);
                const cost = Math.max(0, -equity);
                const available = state.checking >= cost;
                return {
                    ok: available, cost, equity, saleValue, balance: vehicle.balance,
                    message: available ? 'The sale pays off the lien first. Any remaining equity goes to checking.'
                        : `You need ${fmt(cost)} in checking to cover the difference between the sale and the loan payoff.`
                };
            }
            if (vehicle.mode !== 'lease' || !['return', 'buyout'].includes(action)) return fail('Choose an available way to close this contract.');
            const elapsed = state.day >= vehicle.leaseEndDay;
            if (action === 'buyout' && !elapsed) {
                return {
                    ...fail(`Your buyout becomes available on day ${vehicle.leaseEndDay}.`),
                    cost: money(vehicle.residual * (1 + SALES_TAX) + TITLE_FEE), availableDay: vehicle.leaseEndDay
                };
            }
            const earlyTermination = money(Math.max(0, vehicle.term - vehicle.installments) * vehicle.payment);
            const excessMileage = action === 'return' ? leaseMileageFee(vehicle, state.day) : 0;
            const wearMiles = vehicle.leaseWearMiles ?? 0;
            const wearCharges = action === 'return'
                ? money(Math.min(LEASE_WEAR_CAP, Math.max(0, wearMiles - LEASE_WEAR_GRACE_MILES) * LEASE_WEAR_RATE)) : 0;
            const disposition = action === 'return' ? LEASE_DISPOSITION : 0;
            const buyoutTax = action === 'buyout' ? money(vehicle.residual * SALES_TAX) : 0;
            const buyout = action === 'buyout' ? money(vehicle.residual + buyoutTax + TITLE_FEE) : 0;
            const cost = money(vehicle.pastDue + earlyTermination + excessMileage + wearCharges + disposition + buyout);
            const available = state.checking >= cost;
            return {
                ok: available, cost, earlyTermination, excessMileage, disposition, buyoutTax, pastDue: vehicle.pastDue,
                wearMiles, wearCharges, availableDay: action === 'buyout' ? vehicle.leaseEndDay : state.day,
                message: available
                    ? (action === 'buyout' ? 'Purchase the vehicle and keep it.' : 'Return the vehicle and settle the remaining lease costs.')
                    : `You need ${fmt(cost)} in checking to settle this ${action === 'buyout' ? 'buyout' : 'return'}.`
            };
        }

        function closeVehicle(action) {
            const quote = quoteVehicleExit(action);
            if (!quote.ok) return quote;
            const state = getState();
            const vehicle = state.vehicle;
            if (action === 'sell') {
                state.checking = money(state.checking + quote.equity);
                state.vehicle = null;
                record('Vehicle sold and loan lien settled', quote.equity);
                return finish(`Vehicle sold for ${fmt(quote.saleValue)}. Net equity: ${fmt(quote.equity)}.`);
            }
            state.checking = money(state.checking - quote.cost);
            if (action === 'return') {
                state.vehicle = null;
                record('Leased vehicle returned', -quote.cost);
                return finish(`Lease returned. Closing charges totaled ${fmt(quote.cost)}.`);
            }
            Object.assign(vehicle, {
                mode: 'cash', term: 0, installments: 0, payment: 0, nextDue: 0, pastDue: 0,
                leaseEndDay: 0, mileageAllowance: 0, leaseWearMiles: 0, residual: 0, nextCostsDay: state.day + COST_DAYS
            });
            record('Vehicle lease buyout', -quote.cost);
            return finish(`You bought your leased car for ${fmt(quote.cost)} including its closing charges.`);
        }

        function payContract(vehicle, amount) {
            if (vehicle.mode === 'finance') {
                const interest = Math.min(vehicle.unpaidInterest, amount);
                vehicle.unpaidInterest = money(vehicle.unpaidInterest - interest);
                vehicle.balance = money(vehicle.balance - amount);
                if (vehicle.balance === 0) vehicle.nextDue = 0;
            }
            vehicle.pastDue = money(Math.max(0, vehicle.pastDue - amount));
        }

        function payVehicle(value) {
            const state = getState();
            const amount = parseAmount(value);
            const vehicle = state.vehicle;
            const contractDue = vehicle?.mode === 'finance' ? vehicle.balance : vehicle?.pastDue ?? 0;
            const total = money(state.vehicleChargesDue + contractDue);
            if (!total) return fail('You have no outstanding vehicle charges or balance.');
            if (!amount || amount > total) return fail(`Enter a payment between $0.01 and ${fmt(total)}.`);
            if (state.checking < amount) return fail('There are insufficient funds in checking.');
            const expenses = Math.min(amount, state.vehicleChargesDue);
            const contract = money(amount - expenses);
            if (expenses) {
                state.vehicleChargesDue = money(state.vehicleChargesDue - expenses);
                if (vehicle) {
                    const repairPaid = Math.min(expenses, vehicle.repairDue);
                    vehicle.repairDue = money(vehicle.repairDue - repairPaid);
                    vehicle.serviceDue = money(Math.max(0, vehicle.serviceDue - (expenses - repairPaid)));
                }
            }
            if (contract) payContract(vehicle, contract);
            state.checking = money(state.checking - amount);
            record('Vehicle payment', -amount);
            return finish(`Vehicle payment of ${fmt(amount)} received.`);
        }

        function closeDay() {
            const state = getState();
            const vehicle = state.vehicle;
            if (!vehicle) return [];
            const messages = [];
            if (vehicle.nextCostsDay > 0 && state.day >= vehicle.nextCostsDay) {
                const month = Math.max(1, Math.floor((state.day - vehicle.acquiredDay) / COST_DAYS));
                const running = costs(findOffer(vehicle.id), month);
                const repair = vehicle.mode === 'lease' ? 0 : running.repair;
                const total = money(running.base + running.service + repair);
                if (state.checking >= total) {
                    state.checking = money(state.checking - total);
                    record('Vehicle insurance, registration and upkeep', -total);
                    messages.push(`Vehicle running costs of ${fmt(total)} cleared.`);
                } else {
                    state.vehicleChargesDue = money(state.vehicleChargesDue + total);
                    vehicle.serviceDue = money(vehicle.serviceDue + running.service);
                    vehicle.repairDue = money(vehicle.repairDue + repair);
                    record('Vehicle running costs posted', -total);
                    messages.push(`Vehicle costs of ${fmt(total)} are due. Pay them at the dealership.`);
                }
                vehicle.nextCostsDay += COST_DAYS;
                if (vehicle.mode === 'lease' && state.day >= vehicle.leaseEndDay) vehicle.nextCostsDay = 0;
            }
            if (vehicle.nextDue > 0 && state.day >= vehicle.nextDue) {
                vehicle.installments += 1;
                if (vehicle.mode === 'finance') {
                    const interest = money((vehicle.balance - vehicle.unpaidInterest) * vehicle.apr / 12);
                    vehicle.unpaidInterest = money(vehicle.unpaidInterest + interest);
                    vehicle.balance = money(vehicle.balance + interest);
                    vehicle.pastDue = vehicle.installments >= vehicle.term
                        ? vehicle.balance : money(Math.min(vehicle.balance, vehicle.pastDue + vehicle.payment));
                    record('Monthly auto loan interest posted', -interest);
                } else {
                    vehicle.pastDue = money(vehicle.pastDue + vehicle.payment);
                    record('Lease installment posted', -vehicle.payment);
                }
                const available = Math.min(state.checking, vehicle.pastDue);
                if (available) {
                    payContract(vehicle, available);
                    state.checking = money(state.checking - available);
                    record(vehicle.mode === 'lease' ? 'Automatic lease payment' : 'Automatic auto loan payment', -available);
                }
                if (vehicle.pastDue > 0) messages.push(`Vehicle payments of ${fmt(vehicle.pastDue)} are past due.`);
                if (vehicle.balance === 0 && vehicle.mode === 'finance') {
                    vehicle.nextDue = 0;
                    messages.push('Your auto loan is paid in full.');
                } else if (vehicle.mode === 'lease' && vehicle.installments >= vehicle.term) {
                    vehicle.nextDue = 0;
                } else {
                    vehicle.nextDue += COST_DAYS;
                }
            }
            if (vehicle.mode === 'lease' && state.day === vehicle.leaseEndDay) {
                messages.push('Your lease has ended. Visit the dealership to return the car or buy it.');
            }
            return messages;
        }

        function canDrive(state, distance) {
            const vehicle = state.vehicle;
            if (!vehicle || vehicle.repairDue > 0 || (vehicle.mode === 'lease' && state.day >= vehicle.leaseEndDay)) return false;
            return Math.max(state.checking, state.cash) >= fuelCost(findOffer(vehicle.id), distance);
        }

        function travel(value, mode = 'auto') {
            const distance = Number(value);
            if (!Number.isFinite(distance) || distance <= 0 || distance > 25) return fail('Choose a trip of up to 25 miles.');
            if (!['auto', 'car', 'walk'].includes(mode)) return fail('Choose walking or driving.');
            const state = getState();
            const driving = mode !== 'walk' && canDrive(state, distance);
            const minutes = Math.min(maxMinutes - state.minutes, Math.max(1, Math.ceil(distance * (driving ? 4 : 18))));
            const energy = Math.min(state.energy, Math.max(1, Math.ceil(distance * (driving ? 1 : 10))));
            let cost = 0;
            if (driving) {
                const offer = findOffer(state.vehicle.id);
                cost = fuelCost(offer, distance);
                const account = state.checking >= cost ? 'checking' : 'cash';
                state[account] = money(state[account] - cost);
                state.vehicle.mileage = money(state.vehicle.mileage + distance);
                state.vehicle.fuelSpent = money(state.vehicle.fuelSpent + cost);
                if (state.vehicle.mode === 'lease' && state.vehicle.serviceDue > 0) {
                    state.vehicle.leaseWearMiles = money((state.vehicle.leaseWearMiles ?? 0) + distance);
                }
                if (cost) record('Vehicle fuel', -cost);
            }
            state.minutes += minutes;
            state.energy -= energy;
            const trip = { mode: driving ? 'car' : 'walk', minutes, energy, cost, distance };
            state.lastTravel = trip;
            const note = driving ? `Drove ${distance} mi for ${fmt(cost)} in fuel.`
                : mode === 'car' ? `Car unavailable. Walked ${distance} mi.` : `Walked ${distance} mi.`;
            return { ...finish(note), ...trip };
        }

        function summary() {
            const state = getState();
            const vehicle = state.vehicle;
            if (!vehicle) return null;
            const offer = findOffer(vehicle.id);
            const lease = vehicle.mode === 'lease';
            const elapsedMonths = Math.max(1, (state.day - vehicle.acquiredDay) / COST_DAYS);
            const proratedAllowance = lease && vehicle.term ? (vehicle.mileageAllowance / vehicle.term) * elapsedMonths : Infinity;
            const serviceAlert = vehicle.serviceDue > 0 || vehicle.repairDue > 0 ||
                (vehicle.nextCostsDay > 0 && vehicle.nextCostsDay - state.day <= 5);
            const mileageAlert = lease && vehicle.mileage >= proratedAllowance * 0.85;
            return {
                ...vehicle, leaseWearMiles: vehicle.leaseWearMiles ?? 0, name: offer.name, value: valuation(offer, state.day, vehicle), miles: vehicle.mileage,
                canDrive: canDrive(state, 0.5), leaseMilesRemaining: Math.max(0, money(vehicle.mileageAllowance - vehicle.mileage)),
                leaseReturnCost: lease ? quoteVehicleExit('return').cost : null,
                leaseBuyoutCost: lease ? quoteVehicleExit('buyout').cost : null,
                monthlyRunning: offer.insurance + offer.registration + offer.maintenance,
                leaseMatured: lease && state.day >= vehicle.leaseEndDay,
                serviceAlert,
                mileageAlert
            };
        }

        function commitments() {
            const vehicle = getState().vehicle;
            if (!vehicle) return 0;
            const offer = findOffer(vehicle.id);
            const scheduledPayment = vehicle.nextDue ? vehicle.payment : 0;
            return money(scheduledPayment + offer.insurance + offer.registration + offer.maintenance +
                fuelCost(offer, ESTIMATED_ANNUAL_MILES / 12) + offer.service / 6 +
                (vehicle.mode === 'lease' ? 0 : offer.repair / 14));
        }

        return {
            quoteVehicle, acquireVehicle, quoteVehicleExit, payVehicle, closeDay, summary, commitments, travel,
            sellVehicle: () => closeVehicle('sell'), returnLease: () => closeVehicle('return'), buyOutLease: () => closeVehicle('buyout')
        };
    }

    window.FFVehicles = { offers: OFFERS, terms: TERMS, initial, valid, create, tcoBreakdown };
})();
