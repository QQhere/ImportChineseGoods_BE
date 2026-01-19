'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.addColumn('order_returns', 'inspection_images', {
            type: Sequelize.JSON,
            allowNull: true,
            defaultValue: [],
        });
    },

    down: async (queryInterface) => {
        await queryInterface.removeColumn('order_returns', 'inspection_images');
    },
};
