import Matter from "matter-js";
import { Point } from "../../interfaces";

export function setRectangleBodySize(body: Matter.Body, width: number, height: number): void {
    const template = Matter.Bodies.rectangle(0, 0, width, height, {
        isStatic: body.isStatic
    });

    setBodyVertices(body, template.vertices);
};

export function setBodyVertices(body: Matter.Body, vertices: Matter.Vector[]): void {
    Matter.Body.setVertices(body, vertices);
};

export function setBodyPosition(body: Matter.Body, point: Point): void {
    Matter.Body.setPosition(body, point);
};

export function setBodyStatic(body: Matter.Body): void {
    Matter.Body.setStatic(body, true);
};

export function setBodyDynamic(body: Matter.Body): void {
    Matter.Body.setStatic(body, false);
};

export function addToWorld(engine: Matter.Engine, body: Matter.Body): void {
    Matter.Composite.add(engine.world, body);
};

export function removeFromWorld(engine: Matter.Engine, body: Matter.Body): void {
    Matter.Composite.remove(engine.world, body);
};

export function getCircleBodyRadius(body: Matter.Body): number {
    if (body.circleRadius) return body.circleRadius;
    const w = body.bounds.max.x - body.bounds.min.x;
    const h = body.bounds.max.y - body.bounds.min.y;
    return Math.min(w, h) * 0.5;
};

export function setCircleBodyRadius(body: Matter.Body, radius: number): void {
    const currentRadius: number = getCircleBodyRadius(body);
    scaleBody(body, radius / currentRadius);
};

export function scaleBody(body: Matter.Body, scale: number): void {
    if (!Number.isFinite(scale) || Math.abs(scale - 1) < 1e-6) return;
    Matter.Body.scale(body, scale, scale);
};

export function setBodyZero(body: Matter.Body): void {
    Matter.Body.set(body, {
        velocity: { x: 0, y: 0 },
        angularVelocity: 0,
        force: { x: 0, y: 0 },
        torque: 0
    });

    body.positionImpulse.x = 0;
    body.positionImpulse.y = 0;
    body.constraintImpulse.x = 0;
    body.constraintImpulse.y = 0;
    body.constraintImpulse.angle = 0;

    body.speed = 0;
    body.angularSpeed = 0;
    body.motion = 0;
};

export function getImpactSpeed(
    bodyA: Matter.Body,
    bodyB: Matter.Body,
    normal: Matter.Vector
): number {
    const vA = bodyA.velocity;
    const vB = bodyB.velocity;
    const relVx = vB.x - vA.x;
    const relVy = vB.y - vA.y;
    return Math.abs(relVx * normal.x + relVy * normal.y);
}