import p5 from "p5";
import { PLAYER_1, SYSTEM } from "@rcade/plugin-input-classic";
import  { PLAYER_1 as SPINNER1, PLAYER_2 as SPINNER2 } from "@rcade/plugin-input-spinners"

// Rcade game dimensions
const WIDTH = 336;
const HEIGHT = 262;
const PIVOT_A_X = 70;
const PIVOT_B_X = 266;
const BARREL_START_X = 168;
const BARREL_START_Y = 205;
const MAX_SPREAD = 50;
const GRAV = .30
const PIVOT_START_HEIGHT = 235;
const SPEED = 1.5;
const MAX_PUSH = 5.0;

const sketch = (p) => {

    const line_to_plane = (ax, ay, bx, by) => {
        const point = p.createVector(ax, ay);
        const line_vec = p.createVector(by - ay, ax - bx);
        const normal = p5.Vector.normalize(line_vec); 
        let dist = normal.dot(point);
        return [normal, dist];
    }

    // const circle_line_collision = (center, radius, vel, plane_normal, plane_dist) => {
    //     const dist = plane_normal.dot(center) - plane_dist; 
    //     if (Math.abs(dist) < radius) {
    //         return {t: 0.0, intersection: center, hit: true};
    //     } else {
    //         const denom = plane_normal.dot(vel);
    //         if (denom * plane_dist >= 0.0) {
    //             return {t: 0.0, intersection: center, hit: false};
    //         } else {
    //             const r = dist > 0.0 ? radius : -radius;
    //             const t = (r - dist) / denom;
    //             const q = center + t * vel - r * plane_normal;
    //             return {t: t, intersection: q, hit: t >= 0.0 && t <= 1.0}
    //         }
    //     }
    // }

    const static_circle_line_collision = (center, radius, plane_normal, plane_dist) => {
        const dist = plane_normal.dot(center) - plane_dist; 
        if (Math.abs(dist) < radius) {
            return [plane_normal.mult(radius - Math.abs(dist)), true];
        } else {
            return [null, false];
        }
    }

    let pivot_a = PIVOT_START_HEIGHT;
    let pivot_b = PIVOT_START_HEIGHT;
    let barrel_pos = p.createVector(BARREL_START_X, BARREL_START_Y);
    let prev_barrel_pos = p.createVector(0, 0);

    const ballSize = 20;
    let gameStarted = false;

    p.setup = () => {
        p.createCanvas(WIDTH, HEIGHT);
    };

    p.draw = () => {
        p.background(26, 26, 46);

        if (!gameStarted) {
            // Show start screen
            p.fill(255);
            p.textSize(18);
            p.textAlign(p.CENTER, p.CENTER);
            p.text("Press 1P START", WIDTH / 2, HEIGHT / 2);
            p.textSize(12);
            p.text("Use D-PAD to move", WIDTH / 2, HEIGHT / 2 + 30);

            if (SYSTEM.ONE_PLAYER) {
                gameStarted = true;
            }
            return;
        }

        if (barrel_pos.y > 400) {
            barrel_pos.x = BARREL_START_X
            barrel_pos.y = BARREL_START_Y
            prev_barrel_pos.x = BARREL_START_X
            prev_barrel_pos.y = BARREL_START_Y
            pivot_a = PIVOT_START_HEIGHT
            pivot_b = PIVOT_START_HEIGHT
        }

        // Handle input from arcade controls
        const spinner_1_delta = SPINNER1.SPINNER.consume_step_delta();
        const spinner_2_delta = SPINNER2.SPINNER.consume_step_delta();

        pivot_a -= spinner_1_delta * SPEED;
        pivot_b = p.constrain(pivot_b, pivot_a - MAX_SPREAD, pivot_a + MAX_SPREAD);

        pivot_b += spinner_2_delta * SPEED;
        pivot_a = p.constrain(pivot_a, pivot_b - MAX_SPREAD, pivot_b + MAX_SPREAD);
        
        const [normal, dist] = line_to_plane(PIVOT_A_X, pivot_a + ballSize / 2, PIVOT_B_X, pivot_b + ballSize / 2);
        prev_barrel_pos.y -= GRAV
        const barrel_vel = p5.Vector.sub(barrel_pos, prev_barrel_pos)
        barrel_vel.y = Math.max(barrel_vel.y, -3.0)
        prev_barrel_pos = barrel_pos.copy()
        barrel_pos.add(barrel_vel)

        const [push_amt, should_push] = static_circle_line_collision(barrel_pos, ballSize, normal, dist);
        if (should_push && barrel_pos.x >= PIVOT_A_X && barrel_pos.x <= PIVOT_B_X) {
            let new_push = p5.Vector.mult(push_amt, 0.5)
            let push_mag = new_push.mag()
            if (push_mag > MAX_PUSH) {
                new_push = p5.Vector.mult(p5.Vector.normalize(new_push), MAX_PUSH)
                barrel_pos.add(new_push);
            } else {
                barrel_pos.add(new_push);
            }
        }

        // const barrel_vel = p5.Vector.sub(barrel_pos, prev_barrel_pos);

        // let collision = circle_line_collision(barrel_pos, ballSize, barrel_vel, normal, dist);
        // let loops = 10;
        // if (collision.hit && barrel_pos.x >= PIVOT_A_X && barrel_pos.x <= PIVOT_B_X) {
        //     while (collision.hit && loops > 0) {
        //         // prev_barrel_pos = barrel_pos.copy()
        //         barrel_pos.add(p5.Vector.mult(barrel_vel, (collision.t - 0.02)))
        //         barrel_vel.mult(1.0 - collision.t);
        //         const reflection_mag = barrel_vel.dot(normal) * 0.75;
        //         barrel_vel.sub(p5.Vector.mult(normal, reflection_mag));
        //         collision = circle_line_collision(barrel_pos, ballSize, barrel_vel, normal, dist); 
        //         loops -= 1;
        //     }
        // } 


        if (PLAYER_1.A) {
            p.fill(255, 100, 100);
        } else if (PLAYER_1.B) {
            p.fill(100, 255, 100);
        } else {
            p.fill(100, 200, 255);
        }

        p.noStroke();
        p.ellipse(PIVOT_A_X, pivot_a + ballSize / 2, ballSize, ballSize);
        p.ellipse(PIVOT_B_X, pivot_b + ballSize / 2, ballSize, ballSize);
        p.ellipse(barrel_pos.x, barrel_pos.y, ballSize, ballSize);

        p.push()
        p.translate(PIVOT_A_X, pivot_a)
        const angle = Math.atan2(PIVOT_B_X - PIVOT_A_X, pivot_a - pivot_b)
        p.rotate(angle)
        // p.line(0, 0, PIVOT_B_X, pivot_b);
        p.stroke(255, 0, 0)
        p.rect(0, 0, 10, PIVOT_A_X - PIVOT_B_X);
        // p.line(0, 0, 0, PIVOT_A_X - PIVOT_B_X)
        p.pop()
    };
};

new p5(sketch, document.getElementById("sketch"));
