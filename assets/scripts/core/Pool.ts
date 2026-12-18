import { Component, Constructor, Node, NodePool, instantiate } from 'cc';

export class Pool {
    private static pools = new Map<Node, NodePool>();
    private static origin = new Map<Node, Node>();
    private static handles = new Map<Node, Component>();

    static get<T extends Component>(template: Node, parent: Node, type: Constructor<T>): T {
        let pool = Pool.pools.get(template);
        if (!pool) {
            pool = new NodePool();
            Pool.pools.set(template, pool);
        }
        let node = pool.get();
        if (!node) {
            node = instantiate(template);
            Pool.origin.set(node, template);
            Pool.handles.set(node, node.getComponent(type));
        }
        node.active = true;
        node.parent = parent;
        return Pool.handles.get(node) as T;
    }

    static put(node: Node): void {
        const template = Pool.origin.get(node);
        const pool = template ? Pool.pools.get(template) : undefined;
        if (!pool) {
            node.destroy();
            return;
        }
        pool.put(node);
    }

    static clear(): void {
        Pool.pools.forEach((pool) => pool.clear());
        Pool.pools.clear();
        Pool.origin.clear();
        Pool.handles.clear();
    }
}
