const puppeteer = require('puppeteer-extra');
const readline = require('readline');
const fs = require('fs');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

puppeteer.use(StealthPlugin());

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    dim: '\x1b[2m',
    underscore: '\x1b[4m',
    blink: '\x1b[5m',
    reverse: '\x1b[7m',
    hidden: '\x1b[8m',
    fgBlack: '\x1b[30m',
    fgRed: '\x1b[31m',
    fgGreen: '\x1b[32m',
    fgYellow: '\x1b[33m',
    fgBlue: '\x1b[34m',
    fgMagenta: '\x1b[35m',
    fgCyan: '\x1b[36m',
    fgWhite: '\x1b[37m',
    bgBlack: '\x1b[40m',
    bgRed: '\x1b[41m',
    bgGreen: '\x1b[42m',
    bgYellow: '\x1b[43m',
    bgBlue: '\x1b[44m',
    bgMagenta: '\x1b[45m',
    bgCyan: '\x1b[46m',
    bgWhite: '\x1b[47m',
};

async function main() {
    console.clear()
    console.log(`${colors.fgBlue}Zoom Account Generator \nwith https://generator.email/${colors.reset}\n`);
    const numIterations = await askQuestion('How many Create     : ');
    const passwordValue = await askQuestionSecure('Enter your password : ');

    let successfulRegistrations = 0;
    let failedRegistrations = 0;

    for (let i = 0; i < numIterations; i++) {
        console.log(`\n---------- ${i + 1} ----------`);
        const email = await captureEmail();

        if (await register(email, passwordValue)) {
            successfulRegistrations++;
        } else {
            failedRegistrations++;
        }
    }

    console.log(`${colors.fgWhite}\n-------- INFO --------`);
    console.log(`${colors.fgGreen}SUCCESS     :`, successfulRegistrations);
    console.log(`${colors.fgRed}FAILURE     :`, failedRegistrations);
    console.log(`${colors.reset}`)
    console.log(`Success Account has saved into 'akunzoom.txt'`)

    rl.close();
    process.exit();
}

async function captureEmail() {
    const browser = await puppeteer.launch({ headless: `new` });
    const page = await browser.newPage();

    try {
        await page.goto('https://generator.email');
        const emailSelector = '#email_ch_text';
        await page.waitForSelector(emailSelector);
        const email = await page.$eval(emailSelector, element => element.textContent.trim());
        return email;
    } catch (error) {
        console.error('Error capturing email:', error);
    } finally {
        await browser.close();
    }
}

async function register(email, passwordValue) {
    const browser = await puppeteer.launch({ headless: `new` });
    const page = await browser.newPage();

    try {
        console.log(`${colors.fgBlack}[INFO] Opening Zoom Website`)
        await page.goto('https://zoom.us/signup');

        const randomYear = Math.floor(Math.random() * (2000 - 1980 + 1)) + 1980;
        const inputSelector = '#app > div > div.layout-main > div > div > div > div > label';
        console.log(`${colors.fgBlack}[INFO] Year  :`, randomYear)

        await page.waitForSelector(inputSelector);
        await page.type(inputSelector, randomYear.toString());

        const buttonSelector = '#app > div > div.layout-main > div > div > button';
        await page.waitForSelector(buttonSelector);
        await page.click(buttonSelector);

        const emailInputSelector = '#email';
        await page.waitForSelector(emailInputSelector);
        await page.type(emailInputSelector, email);
        await page.waitForTimeout(1000);
        console.log(`${colors.fgBlack}[INFO] Email :`, email)

        const customButtonSelector = '#app > div > div.layout-main > div > div:nth-child(2) > button';

        let customButtonFound = true;
        let attemptCount = 0;
        const maxAttempts = 3;

        while (customButtonFound && attemptCount < maxAttempts) {
            try {
                await page.waitForSelector(customButtonSelector, { timeout: 5000 });
                await page.click(customButtonSelector);
                await page.waitForTimeout(1000);
            } catch (error) {
                customButtonFound = false;
            } finally {
                attemptCount++;
            }
        }

        const verificationCodeSelector = '#app > div > div.layout-main > div > div.mgt-md.verification-code-wrap > div > input';
        await page.waitForSelector(verificationCodeSelector, { timeout: 30000 });
        console.log(`${colors.fgBlack}[INFO] Opening https://generator.email`)

        const newPage = await browser.newPage();
        await newPage.goto(`https://generator.email/${email}`);

        let innerText;
        let retryCount = 0;
        const maxRetries = 3;
        console.log(`${colors.fgBlack}[INFO] Waiting Code OTP`)
        while (!innerText && retryCount < maxRetries) {
            try {
                innerText = await newPage.$eval(
                    '#email-table > div.e7m.row.list-group-item > div.e7m.col-md-12.ma1 > div.e7m.mess_bodiyy > table > tbody > tr > td > table > tbody > tr:nth-child(2) > td > table > tbody > tr:nth-child(4) > td > div',
                    element => element.innerText
                );
            } catch (error) {
                // Handle any errors
            }

            if (!innerText) {
                await newPage.reload();
                await newPage.waitForTimeout(2000);
                retryCount++;
            }
        }

        if (innerText) {
            console.log(`${colors.fgBlack}[INFO] OTP   :`, innerText)
            await page.bringToFront();

            const verificationCodeSelector = '#app > div > div.layout-main > div > div.mgt-md.verification-code-wrap > div > input';
            await page.waitForSelector(verificationCodeSelector);
            await page.type(verificationCodeSelector, innerText);

            const verifyButtonSelector = '#app > div > div.layout-main > div > div.form-width-sm.verify-btn-wrap.mgt-lg > button';
            await page.waitForSelector(verifyButtonSelector);
            await page.click(verifyButtonSelector);

            console.log(`${colors.fgBlack}[INFO] Filling User Forms`)
            const firstNameSelector = '#firstName';
            await page.waitForSelector(firstNameSelector);
            await page.type(firstNameSelector, 'Zoom');

            const lastNameSelector = '#lastName';
            await page.waitForSelector(lastNameSelector);
            await page.type(lastNameSelector, 'Ku');

            const passwordSelector = 'input[name="password"]';
            await page.waitForSelector(passwordSelector);
            await page.type(passwordSelector, passwordValue);

            const submitButtonSelector = '#app > div > div.layout-main > div > div > button';
            await page.waitForSelector(submitButtonSelector);
            await page.click(submitButtonSelector);
            
            const passwordErrorMessageSelector = '#password-form > div.set-password-wrap > div > div > div > span';
            const passwordErrorMessage = await page.$(passwordErrorMessageSelector);
        
            if (passwordErrorMessage) {
              console.log(`${colors.fgRed}[INFO] Please choose another Password.${colors.reset}`);
              return false;
            }

            const welcomeMessageSelector = 'span.zm-dialog__title';
            await page.waitForSelector(welcomeMessageSelector);

            const welcomeMessage = await page.$eval(welcomeMessageSelector, element => element.textContent.trim());

            if (welcomeMessage === 'Welcome to Zoom') {
                console.log(`${colors.fgBlack}[INFO] Success Registration`)

                const profilePageUrl = 'https://us05web.zoom.us/profile';
                await page.goto(profilePageUrl);
                const twoFactorAuthButtonSelector = '#profile_two_factor_auth > div:nth-child(1) > button';
                await page.waitForSelector(twoFactorAuthButtonSelector);
                await page.click(twoFactorAuthButtonSelector);

                const passwordInputSelector = '#profile_two_factor_auth > div:nth-child(2) > div > div.zm-dialog__body > div > input';
                await page.waitForSelector(passwordInputSelector);
                await page.type(passwordInputSelector, passwordValue);

                const submitButtonSelector = '#profile_two_factor_auth > div:nth-child(2) > div > div.zm-dialog__footer > span > button.zm-button--primary.zm-button--small.zm-button';
                await page.waitForSelector(submitButtonSelector);
                await page.click(submitButtonSelector);

                const innerTextSelector = '#profile_two_factor_auth > div:nth-child(1) > div > div:nth-child(1)';
                await page.waitForSelector(innerTextSelector);

                const innerText = await page.$eval(innerTextSelector, element => element.innerText.trim());
                console.log(`\n${colors.fgGreen}Zoom Accounts + 2FA`)
                console.log(`Email    : ${email}`)
                console.log(`Password : ${passwordValue}`)
                console.log(`2FA      : ${innerText}${colors.reset}`);
                saveAccountInfo(email, passwordValue);
                return true;

            } else {
                console.log(welcomeMessage);
            }

        } else {
            console.log('2FA Not Activated');
        }

        await newPage.close();
        await browser.close();
    } catch (error) {
        console.error(`\n${colors.bgRed}${colors.fgWhite}Sorry, Error During Registration!${colors.reset}`, error)
        return false;
    }
}


function saveAccountInfo(email, password) {
    const fileName = 'akunzoom.txt';
    const content = `${email} : ${password}\n`;

    if (!fs.existsSync(fileName)) {
        fs.writeFileSync(fileName, '');
    }

    fs.appendFileSync(fileName, content);
}


function askQuestion(question) {
    return new Promise(resolve => {
        rl.question(question, answer => {
            resolve(parseInt(answer));
        });
    });
}

function askQuestionSecure(question) {
    return new Promise(resolve => {
        rl.question(question, answer => {
            resolve(answer);
        });
    });
}

main();
